import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import { withColours } from '@/lib/catalog';
import { getCountry, getHiddenCategories } from '@/lib/country';
import { availableProducts, isAllowed, isHome, localize } from '@/lib/availability';
import { discountPct } from '@/lib/utils';
import ProductCard from '@/components/ProductCard';
import CollectionToolbar from '@/components/CollectionToolbar';

const PER_PAGE = 24;
const GENDERS = { men: 'MEN', women: 'WOMEN', kids: 'KIDS' };
const GENDER_LABEL = { MEN: 'Men', WOMEN: 'Women', KIDS: 'Kids', UNISEX: 'Unisex' };
const GROUPS = {
  accessories: ['bags', 'wallets', 'belts', 'socks', 'shoe-care', 'insoles'],
  fragrances: ['perfumes', 'body-mists'],
};
const SORTS = {
  featured: [{ isFeatured: 'desc' }, { isBestSeller: 'desc' }, { id: 'desc' }],
  best: [{ isBestSeller: 'desc' }, { id: 'desc' }],
  az: [{ name: 'asc' }],
  za: [{ name: 'desc' }],
  'price-asc': [{ price: 'asc' }],
  'price-desc': [{ price: 'desc' }],
  oldest: [{ id: 'asc' }],
  newest: [{ id: 'desc' }],
};
const SPECIAL = {
  all: ['All products', {}],
  sale: ['Sale', {}], // reduced items are picked out below, using the visitor's own prices
  'new-arrivals': ['New Arrivals', { isNew: true }],
  'best-sellers': ['Best Sellers', { isBestSeller: true }],
};

export async function generateMetadata(props) {
  const params = await props.params;
  return { title: params.slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) };
}

async function resolve(slug, country) {
  if (SPECIAL[slug]) return { title: SPECIAL[slug][0], where: SPECIAL[slug][1] };
  const title = slug[0].toUpperCase() + slug.slice(1);
  if (GENDERS[slug]) return { title, where: { gender: { in: [GENDERS[slug], 'UNISEX'] } } };
  if (GROUPS[slug]) {
    const hidden = await getHiddenCategories(country);
    if (GROUPS[slug].every((s) => hidden.includes(s))) notFound();
    return { title, where: { category: { slug: { in: GROUPS[slug] } } } };
  }
  const [cat, col] = await Promise.all([
    prisma.category.findUnique({ where: { slug } }),
    prisma.collection.findUnique({ where: { slug } }),
  ]);
  if (cat) {
    if (!isAllowed(cat, country)) notFound();
    return { title: cat.name, where: { categoryId: cat.id } };
  }
  if (col) return { title: col.name, description: col.description, where: { collections: { some: { id: col.id } } } };
  notFound();
}

// counts how many products carry each value
const tally = (products, values) => {
  const map = new Map();
  products.forEach((p) => new Set(values(p).filter(Boolean)).forEach((v) => map.set(v, (map.get(v) || 0) + 1)));
  return [...map].sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
};

export default async function Collection(props) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const { slug } = params;
  const sp = Object.fromEntries(Object.entries(searchParams || {}).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
  const country = await getCountry();
  const { title, description, where } = await resolve(slug, country);

  let orderBy = SORTS[sp.sort] || SORTS.featured;
  if (!isHome(country) && sp.sort?.startsWith('price')) orderBy = [{ priceUsdCents: sp.sort === 'price-asc' ? 'asc' : 'desc' }];
  const base = (
    await prisma.product.findMany({
      where: availableProducts(country, where),
      include: { variants: true, category: true },
      orderBy,
    })
  ).map((p) => localize(p, country));

  const list = (k) => (sp[k] ? sp[k].split(',') : []);
  const [genders, sizes, colors, types] = ['gender', 'size', 'color', 'type'].map(list);
  // price filters are typed in rupees or dollars; dollar prices are stored in cents
  const unit = isHome(country) ? 1 : 100;
  const min = parseFloat(sp.min) * unit, max = parseFloat(sp.max) * unit, discount = parseInt(sp.discount);

  const matched = base.filter((p) =>
    (!genders.length || genders.includes(p.gender) || p.gender === 'UNISEX') &&
    (!sizes.length || p.variants.some((v) => v.stock > 0 && sizes.includes(v.size))) &&
    (!colors.length || colors.includes(p.color)) &&
    (!types.length || types.includes(p.category?.slug)) &&
    (sp.sale !== '1' || discountPct(p) > 0) &&
    (slug !== 'sale' || discountPct(p) > 0) &&
    (sp.new !== '1' || p.isNew) &&
    (isNaN(discount) || discountPct(p) >= discount) &&
    (isNaN(min) || p.price >= min) &&
    (isNaN(max) || p.price <= max)
  );

  const show = Math.max(PER_PAGE, parseInt(sp.show) || PER_PAGE);
  const products = await withColours(matched.slice(0, show), country);
  const categoryNames = new Map(base.filter((p) => p.category).map((p) => [p.category.slug, p.category.name]));

  const facets = [
    { key: 'gender', title: 'Gender', options: tally(base, (p) => [p.gender]).filter(([v]) => v !== 'UNISEX').map(([v, count]) => ({ value: v, label: GENDER_LABEL[v], count })) },
    { key: 'size', title: 'Size', options: tally(base, (p) => p.variants.map((v) => v.size)).map(([v]) => ({ value: v, label: v })) },
    { key: 'color', title: 'Colour', options: tally(base, (p) => [p.color]).map(([v, count]) => ({ value: v, label: v, count })) },
    { key: 'type', title: 'Type', options: tally(base, (p) => [p.category?.slug]).map(([v, count]) => ({ value: v, label: categoryNames.get(v), count })) },
  ];

  const more = new URLSearchParams(Object.entries({ ...sp, show: show + PER_PAGE }));
  const heading = genders.length === 1 && GENDER_LABEL[genders[0]] && !GENDERS[slug] ? `${GENDER_LABEL[genders[0]]}: ${title}` : title;

  return (
    <>
      <section className="dark-bg">
        <div className="wrap chero relative">
          <nav className="crumb"><Link href="/">Home</Link><span>/</span><span>{title}</span></nav>
          <p className="eyebrow mt-5 !text-brand-sand">Fresh this season</p>
          <h1>{heading}</h1>
          <span className="rule" />
          {description && <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-brand-sand">{description}</p>}
        </div>
      </section>

      <Suspense>
        <CollectionToolbar count={matched.length} facets={facets} priceUnit={isHome(country) ? 'Rs.' : 'US$'} />
      </Suspense>

      <div className="wrap pb-14">
        {products.length === 0 ? (
          <div className="py-24 text-center">
            <h2 className="text-xl">No products found</h2>
            <p className="mt-2 text-sm text-brand/60">Try removing a filter.</p>
            <Link href={`/collections/${slug}`} className="btn mt-6">Clear filters</Link>
          </div>
        ) : (
          <div className="pgrid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        )}
        {matched.length > show && (
          <div className="mt-12 text-center">
            <Link href={`/collections/${slug}?${more}`} scroll={false} className="btn-outline">Load more</Link>
            <p className="mt-3 text-xs text-brand/55">({matched.length - show} left)</p>
          </div>
        )}
      </div>
    </>
  );
}
