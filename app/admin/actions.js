'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { slugify } from '@/lib/utils';
import { IMAGE_TYPES } from '@/lib/uploads';
import { collectRemovedUploadPaths, imageList, releaseUploadPaths } from '@/lib/uploadCleanup';
import { cancelPayment } from '@/lib/payments';
import { queueOrderEmail } from '@/lib/emails';
import { ONE_SIZE } from '@/lib/sizes';

const s = (fd, k) => String(fd.get(k) ?? '').trim();
const n = (fd, k) => { const v = parseInt(s(fd, k)); return isNaN(v) ? null : v; };
const done = (p) => { revalidatePath('/', 'layout'); redirect(p); };
// after changing a row, return to the same page and filters of the list it was on
const backTo = async (path) => {
  const from = URL.parse((await headers()).get('referer') || '');
  if (from?.pathname !== path) return path;
  from.searchParams.delete('error');
  return path + from.search;
};
const cents = (fd, k) => { const v = Number(s(fd, k)); return Number.isFinite(v) && v > 0 && v < 1000000 ? Math.round(v * 100) : null; };
const markets = (fd) => ({ inPakistan: fd.get('inPakistan') === 'on', isWorldwide: fd.get('isWorldwide') === 'on' });

async function saveUploads(fd, field = 'files') {
  const out = [];
  const files = fd.getAll(field).filter((f) => f && typeof f === 'object' && f.size > 0);
  if (!files.length) return out;
  const dir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(dir, { recursive: true });
  for (const f of files) {
    const ext = (path.extname(f.name) || '.jpg').toLowerCase().replace(/[^.a-z0-9]/g, '');
    if (!IMAGE_TYPES[ext]) continue; // photos only
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
    await writeFile(path.join(dir, name), Buffer.from(await f.arrayBuffer()));
    out.push('/uploads/' + name);
  }
  return out;
}

/* ---------- Products ---------- */
// "40:10" per line -> [{ size: '40', stock: 10 }], ignoring blanks and repeated sizes
const parseSizes = (text) => {
  const map = new Map();
  text.split('\n').map((l) => l.trim()).filter(Boolean).forEach((l) => {
    const [size, stock] = l.split(':');
    if (size.trim()) map.set(size.trim(), Math.max(0, parseInt(stock) || 0));
  });
  return [...map].map(([size, stock]) => ({ size, stock }));
};
const hasSizesOn = (fd) => fd.get('hasSizes') === 'on';
const variantsFromForm = (fd, { suffix = '', hasSizes: forceHasSizes } = {}) => {
  const sized = forceHasSizes ?? hasSizesOn(fd);
  if (!sized) {
    const key = suffix ? `stock_${suffix}` : 'stock';
    return [{ size: ONE_SIZE, stock: Math.max(0, n(fd, key) ?? 0) }];
  }
  const sizesKey = suffix ? `sizes_${suffix}` : 'sizes';
  return parseSizes(s(fd, sizesKey));
};
const productImages = async (fd) => {
  const uploaded = await saveUploads(fd);
  const typed = s(fd, 'images').split('\n').map((x) => x.trim()).filter(Boolean);
  return [...typed, ...uploaded];
};
const fail = (page, message) => redirect(`${page}?error=${encodeURIComponent(message)}`);
const hasFiles = (fd, field) => fd.getAll(field).some((f) => f && typeof f === 'object' && f.size > 0);
const typedImages = (fd, field) => s(fd, field).split('\n').map((x) => x.trim()).filter(Boolean);

// reads and checks the extra colour rows of a new product, before anything is saved
async function readExtraColours(fd, mainColor, mainSku) {
  const keys = fd.getAll('extra').map(String).filter((k) => /^\d+$/.test(k));
  if (!keys.length) return { rows: [] };
  if (!mainColor) return { error: 'Enter a name in “Colour” for the first colour.' };
  const names = new Set([mainColor.toLowerCase()]);
  const skus = new Set([mainSku.toLowerCase()]);
  const rows = [];
  for (const k of keys) {
    const color = s(fd, `color_${k}`);
    if (!color) return { error: 'Every colour needs a name.' };
    if (names.has(color.toLowerCase())) return { error: `The colour "${color}" is entered twice.` };
    names.add(color.toLowerCase());
    const sku = s(fd, `sku_${k}`) || `${mainSku}-${slugify(color).toUpperCase() || k}`;
    if (skus.has(sku.toLowerCase()) || (await prisma.product.findUnique({ where: { sku } }))) return { error: `SKU "${sku}" is already used.` };
    skus.add(sku.toLowerCase());
    if (!hasFiles(fd, `files_${k}`) && !typedImages(fd, `images_${k}`).length) return { error: `Add at least one photo for "${color}".` };
    rows.push({ k, color, sku });
  }
  return { rows };
}

export async function saveProduct(fd) {
  await requireAdmin();
  const id = n(fd, 'id');
  const name = s(fd, 'name');
  const sku = s(fd, 'sku');
  if (!name || !sku) return { error: 'Name and SKU are required.' };
  const clash = await prisma.product.findUnique({ where: { sku } });
  if (clash && clash.id !== id) return { error: `SKU "${sku}" is already used by another product.` };
  const extra = id ? { rows: [] } : await readExtraColours(fd, s(fd, 'color'), sku);
  if (extra.error) return { error: extra.error };
  const images = (await productImages(fd)).join('\n') || '/placeholder.svg';
  const data = {
    name,
    sku,
    description: s(fd, 'description') || null,
    price: Math.max(0, n(fd, 'price') ?? 0),
    comparePrice: n(fd, 'comparePrice'),
    priceUsdCents: cents(fd, 'priceUsd'),
    comparePriceUsdCents: cents(fd, 'comparePriceUsd'),
    gender: s(fd, 'gender') || 'UNISEX',
    color: s(fd, 'color') || null,
    images,
    isFeatured: fd.get('isFeatured') === 'on',
    isBestSeller: fd.get('isBestSeller') === 'on',
    isNew: fd.get('isNew') === 'on',
    isHandmade: fd.get('isHandmade') === 'on',
    isActive: fd.get('isActive') === 'on',
    hasSizes: hasSizesOn(fd),
    categoryId: n(fd, 'categoryId'),
    ...markets(fd),
  };
  if (!data.inPakistan && !data.isWorldwide) return { error: 'Tick Pakistan, Worldwide, or both. To hide a product, untick “Active” instead.' };
  if (data.inPakistan && !(data.price > 0)) return { error: 'Enter a price in rupees, or untick Pakistan.' };
  if (data.isWorldwide && !data.priceUsdCents) return { error: 'Enter a price in US dollars, or untick Worldwide.' };
  const colIds = fd.getAll('collections').map((x) => ({ id: parseInt(x) }));
  const variants = variantsFromForm(fd);
  if (data.hasSizes && !variants.length) return { error: 'Enter at least one size and stock (e.g. 7:10).' };

  let productId = id;
  let previousImages = null;
  if (id) {
    const before = await prisma.product.findUnique({ where: { id } });
    previousImages = before?.images ?? '';
    const others = await prisma.product.findMany({ where: { name: before.name, gender: before.gender, NOT: { id } }, select: { id: true } });
    await prisma.product.update({ where: { id }, data: { ...data, collections: { set: colIds } } });
    // colours are grouped by name and gender, so those two always stay in step
    const shareAll = fd.get('applyToColours') === 'on';
    for (const o of others) {
      await prisma.product.update({
        where: { id: o.id },
        data: {
          name: data.name,
          gender: data.gender,
          ...(shareAll && { isHandmade: data.isHandmade, hasSizes: data.hasSizes, description: data.description, price: data.price, comparePrice: data.comparePrice, priceUsdCents: data.priceUsdCents, comparePriceUsdCents: data.comparePriceUsdCents, inPakistan: data.inPakistan, isWorldwide: data.isWorldwide, categoryId: data.categoryId, collections: { set: colIds } }),
        },
      });
    }
  } else {
    const stamp = Date.now().toString().slice(-5);
    const others = [];
    for (const row of extra.rows) {
      const photos = [...typedImages(fd, `images_${row.k}`), ...(await saveUploads(fd, `files_${row.k}`))];
      const rowVariants = variantsFromForm(fd, { suffix: row.k });
      others.push({
        ...data,
        color: row.color,
        sku: row.sku,
        images: photos.join('\n'),
        // only the first colour is promoted on the home page
        isFeatured: false,
        isBestSeller: false,
        slug: `${slugify(`${name}-${row.color}`)}-${stamp}${row.k}`,
        variants: { create: rowVariants.length ? rowVariants : variants.map((v) => ({ size: v.size, stock: 0 })) },
        collections: { connect: colIds },
      });
    }
    // all colours are created together, or none
    const [created] = await prisma.$transaction([
      prisma.product.create({
        data: { ...data, slug: slugify(name) + '-' + stamp, collections: { connect: colIds } },
      }),
      ...others.map((o) => prisma.product.create({ data: o })),
    ]);
    productId = created.id;
  }
  await prisma.variant.deleteMany({ where: { productId } });
  if (variants.length) await prisma.variant.createMany({ data: variants.map((v) => ({ ...v, productId })) });
  if (id) await releaseUploadPaths(prisma, collectRemovedUploadPaths(previousImages, images), { productId: id });
  // a new product opens again so more colours can be added to it
  done(id ? '/admin/products' : `/admin/products/${productId}?saved=created`);
}

export async function addColour(fd) {
  await requireAdmin();
  const base = await prisma.product.findUnique({ where: { id: n(fd, 'baseId') }, include: { collections: true } });
  if (!base) redirect('/admin/products');
  const page = `/admin/products/${base.id}`;
  const color = s(fd, 'color');
  if (!color) fail(page, 'Enter a colour name.');
  const siblings = await prisma.product.findMany({ where: { name: base.name, gender: base.gender } });
  if (siblings.some((x) => (x.color || '').toLowerCase() === color.toLowerCase())) fail(page, `This product already has the colour "${color}".`);
  const sku = s(fd, 'sku') || `${base.sku}-${slugify(color).toUpperCase()}`;
  if (await prisma.product.findUnique({ where: { sku } })) fail(page, `SKU "${sku}" is already used by another product.`);
  const images = await productImages(fd);
  if (!images.length) fail(page, 'Add at least one photo for the new colour.');

  const created = await prisma.product.create({
    data: {
      name: base.name,
      slug: `${slugify(`${base.name}-${color}`)}-${Date.now().toString().slice(-5)}`,
      sku,
      color,
      images: images.join('\n'),
      description: base.description,
      price: base.price,
      comparePrice: base.comparePrice,
      gender: base.gender,
      categoryId: base.categoryId,
      priceUsdCents: base.priceUsdCents,
      comparePriceUsdCents: base.comparePriceUsdCents,
      inPakistan: base.inPakistan,
      isWorldwide: base.isWorldwide,
      isNew: base.isNew,
      isHandmade: base.isHandmade,
      hasSizes: base.hasSizes,
      collections: { connect: base.collections.map((c) => ({ id: c.id })) },
      variants: { create: variantsFromForm(fd, { hasSizes: base.hasSizes }) },
    },
  });
  done(`/admin/products/${created.id}?saved=colour`);
}

// One-off helper: works out missing dollar prices from a rate the admin chooses, rounded up to whole dollars
export async function fillUsdPrices(fd) {
  await requireAdmin();
  const rate = Number(s(fd, 'rate'));
  if (!(rate >= 1 && rate <= 100000)) redirect('/admin/products');
  const missing = await prisma.product.findMany({ where: { isWorldwide: true, price: { gt: 0 }, OR: [{ priceUsdCents: null }, { priceUsdCents: 0 }] } });
  const toCents = (rupees) => Math.ceil(rupees / rate) * 100;
  await prisma.$transaction(
    missing.map((p) => prisma.product.update({
      where: { id: p.id },
      data: { priceUsdCents: toCents(p.price), comparePriceUsdCents: p.comparePrice > p.price ? toCents(p.comparePrice) : null },
    }))
  );
  done(await backTo('/admin/products'));
}

// Deletes one colour from the product page, then stays with the same product if it has other colours.
export async function deleteColour(fd) {
  await requireAdmin();
  const target = await prisma.product.findUnique({ where: { id: n(fd, 'id') } });
  if (!target) redirect('/admin/products');
  await prisma.product.delete({ where: { id: target.id } });
  await releaseUploadPaths(prisma, imageList(target.images), { productId: target.id });
  // colours are the products sharing a name and gender
  const where = { name: target.name, gender: target.gender };
  const open = n(fd, 'openId');
  const stay = (await prisma.product.findFirst({ where: { ...where, id: open ?? 0 } })) || (await prisma.product.findFirst({ where, orderBy: { id: 'asc' } }));
  done(stay ? `/admin/products/${stay.id}?saved=colour-deleted` : '/admin/products');
}

export async function deleteProduct(fd) {
  await requireAdmin();
  const id = n(fd, 'id');
  const existing = await prisma.product.findUnique({ where: { id }, select: { images: true } });
  await prisma.product.delete({ where: { id } });
  await releaseUploadPaths(prisma, imageList(existing?.images), { productId: id });
  done(await backTo('/admin/products'));
}

/* ---------- Categories / Collections ---------- */
export async function saveCategory(fd) {
  await requireAdmin();
  const name = s(fd, 'name');
  if (!name) return;
  const data = { name, slug: slugify(name), image: s(fd, 'image') || null, sortOrder: n(fd, 'sortOrder') ?? 0, ...markets(fd) };
  if (!data.inPakistan && !data.isWorldwide) redirect(`/admin/categories?error=${encodeURIComponent(`Tick Pakistan, Worldwide, or both for “${name}”.`)}`);
  const [uploaded] = await saveUploads(fd);
  if (uploaded) data.image = uploaded;
  const id = n(fd, 'id');
  const before = id ? await prisma.category.findUnique({ where: { id }, select: { image: true } }) : null;
  if (id) await prisma.category.update({ where: { id }, data });
  else await prisma.category.create({ data });
  if (id) await releaseUploadPaths(prisma, collectRemovedUploadPaths(before?.image, data.image), { categoryId: id });
  done(id ? await backTo('/admin/categories') : '/admin/categories');
}
export async function deleteCategory(fd) {
  await requireAdmin();
  const id = n(fd, 'id');
  const existing = await prisma.category.findUnique({ where: { id }, select: { image: true } });
  await prisma.category.delete({ where: { id } });
  await releaseUploadPaths(prisma, existing?.image ? [existing.image] : [], { categoryId: id });
  done(await backTo('/admin/categories'));
}
export async function saveCollection(fd) {
  await requireAdmin();
  const name = s(fd, 'name');
  if (!name) return;
  const data = { name, slug: slugify(name), description: s(fd, 'description') || null, image: s(fd, 'image') || null };
  const [uploaded] = await saveUploads(fd);
  if (uploaded) data.image = uploaded;
  const id = n(fd, 'id');
  if (id) await prisma.collection.update({ where: { id }, data });
  else await prisma.collection.create({ data });
  done(id ? await backTo('/admin/categories') : '/admin/categories');
}
export async function deleteCollection(fd) {
  await requireAdmin();
  await prisma.collection.delete({ where: { id: n(fd, 'id') } });
  done(await backTo('/admin/categories'));
}

/* ---------- Orders ---------- */
export async function updateOrderStatus(fd) {
  await requireAdmin();
  const id = n(fd, 'id');
  const status = s(fd, 'status');
  const order = await prisma.order.findUnique({ where: { id }, include: { items: true } });
  if (!order) return;
  const page = `/admin/orders/${id}`;
  const refuse = (message) => redirect(`${page}?error=${encodeURIComponent(message)}`);
  if (order.paymentMethod === 'STRIPE' && order.paymentStatus !== 'PAID') {
    if (status === 'PENDING' && order.status === 'PENDING') return done(page);
    if (status !== 'CANCELLED') refuse('This card order is not paid, so it cannot be confirmed or shipped.');
    // closes Stripe's payment page and restores stock in one step
    if (order.status !== 'CANCELLED') {
      const released = await cancelPayment(order).catch(() => false);
      if (!released) refuse('Could not cancel: the payment may be in progress. Check it in Stripe and try again.');
      queueOrderEmail(id, 'status');
    }
    return done(page);
  }
  // restock when an order gets cancelled
  if (status === 'CANCELLED' && order.status !== 'CANCELLED') {
    for (const it of order.items) {
      if (it.productId) await prisma.variant.updateMany({ where: { productId: it.productId, size: it.size }, data: { stock: { increment: it.qty } } });
    }
  }
  await prisma.order.update({ where: { id }, data: { status } });
  if (status !== order.status) queueOrderEmail(id, 'status');
  done(`/admin/orders/${id}`);
}

/* ---------- Banners ---------- */
export async function saveBanner(fd) {
  await requireAdmin();
  const data = {
    title: s(fd, 'title'), subtitle: s(fd, 'subtitle') || null, image: s(fd, 'image') || null,
    link: s(fd, 'link') || null, position: s(fd, 'position') || 'home-hero',
    sortOrder: n(fd, 'sortOrder') ?? 0, isActive: fd.get('isActive') === 'on',
  };
  const up = await saveUploads(fd);
  if (up[0]) data.image = up[0];
  const id = n(fd, 'id');
  if (id) await prisma.banner.update({ where: { id }, data });
  else await prisma.banner.create({ data });
  done(id ? await backTo('/admin/banners') : '/admin/banners');
}
export async function deleteBanner(fd) {
  await requireAdmin();
  await prisma.banner.delete({ where: { id: n(fd, 'id') } });
  done(await backTo('/admin/banners'));
}

/* ---------- Blog ---------- */
export async function saveBlog(fd) {
  await requireAdmin();
  const title = s(fd, 'title');
  const data = { title, excerpt: s(fd, 'excerpt') || null, content: s(fd, 'content'), image: s(fd, 'image') || null, published: fd.get('published') === 'on' };
  const up = await saveUploads(fd);
  if (up[0]) data.image = up[0];
  const id = n(fd, 'id');
  if (id) await prisma.blogPost.update({ where: { id }, data });
  else await prisma.blogPost.create({ data: { ...data, slug: slugify(title) + '-' + Date.now().toString().slice(-4) } });
  done(id ? await backTo('/admin/blog') : '/admin/blog');
}
export async function deleteBlog(fd) {
  await requireAdmin();
  await prisma.blogPost.delete({ where: { id: n(fd, 'id') } });
  done(await backTo('/admin/blog'));
}

/* ---------- CMS pages ---------- */
export async function savePage(fd) {
  await requireAdmin();
  const title = s(fd, 'title');
  const data = { title, content: s(fd, 'content') };
  const id = n(fd, 'id');
  if (id) await prisma.page.update({ where: { id }, data });
  else await prisma.page.create({ data: { ...data, slug: s(fd, 'slug') ? slugify(s(fd, 'slug')) : slugify(title) } });
  done(id ? await backTo('/admin/pages') : '/admin/pages');
}
export async function deletePage(fd) {
  await requireAdmin();
  await prisma.page.delete({ where: { id: n(fd, 'id') } });
  done(await backTo('/admin/pages'));
}

/* ---------- Stores ---------- */
export async function saveStore(fd) {
  await requireAdmin();
  const data = { name: s(fd, 'name'), city: s(fd, 'city'), address: s(fd, 'address'), phone: s(fd, 'phone') || null, hours: s(fd, 'hours') || null };
  const id = n(fd, 'id');
  if (id) await prisma.store.update({ where: { id }, data });
  else await prisma.store.create({ data });
  done(id ? await backTo('/admin/stores') : '/admin/stores');
}
export async function deleteStore(fd) {
  await requireAdmin();
  await prisma.store.delete({ where: { id: n(fd, 'id') } });
  done(await backTo('/admin/stores'));
}

/* ---------- Subscribers / customers ---------- */
export async function deleteSubscriber(fd) {
  await requireAdmin();
  await prisma.subscriber.delete({ where: { id: n(fd, 'id') } });
  done(await backTo('/admin/subscribers'));
}
