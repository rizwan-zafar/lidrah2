'use server';
// Everything an affiliate can change. Each action works only on the signed-in person's own page.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { needsVerification } from '@/lib/verify';
import { AUTO_APPROVE_KEY, MAX_PRODUCTS, productUrl, usernameProblem } from '@/lib/affiliate';
import { saveAffiliateImage } from '@/lib/affiliate-image';

const DASH = '/affiliate/dashboard';
const s = (fd, k) => String(fd.get(k) ?? '').trim();
const done = (saved) => {
  revalidatePath('/', 'layout');
  redirect(`${DASH}?saved=${saved}`);
};

async function member() {
  const user = await requireUser();
  if (needsVerification(user)) redirect(`/account/verify?next=${DASH}`);
  return user;
}
async function owner() {
  const user = await member();
  const profile = await prisma.affiliateProfile.findUnique({ where: { userId: user.id } });
  if (!profile) redirect(DASH);
  return profile;
}

// The forms use these with useActionState: an { error } keeps everything that was typed.
export async function createProfile(_state, fd) {
  const user = await member();
  const username = s(fd, 'username').toLowerCase();
  const displayName = s(fd, 'displayName');
  const bio = s(fd, 'bio');
  const problem = usernameProblem(username);
  if (problem) return { error: problem };
  if (!displayName || displayName.length > 80) return { error: 'Enter a page name of up to 80 letters.' };
  if (bio.length > 300) return { error: 'The introduction can be up to 300 letters.' };
  if (fd.get('agree') !== 'on') return { error: 'Please accept the affiliate rules.' };
  if (await prisma.affiliateProfile.findUnique({ where: { username } })) return { error: 'That username is taken. Please choose another.' };
  const auto = await prisma.setting.findUnique({ where: { key: AUTO_APPROVE_KEY } }).catch(() => null);
  if (!(await prisma.affiliateProfile.findUnique({ where: { userId: user.id } }))) {
    await prisma.affiliateProfile.create({ data: { userId: user.id, username, displayName, bio: bio || null, status: auto?.value === '1' ? 'APPROVED' : 'PENDING' } });
  }
  done('created');
}

export async function updatePage(_state, fd) {
  const profile = await owner();
  const displayName = s(fd, 'displayName');
  const bio = s(fd, 'bio');
  if (!displayName || displayName.length > 80) return { error: 'Enter a page name of up to 80 letters.' };
  if (bio.length > 300) return { error: 'The introduction can be up to 300 letters.' };
  await prisma.affiliateProfile.update({ where: { id: profile.id }, data: { displayName, bio: bio || null } });
  done('page');
}

export async function saveItem(_state, fd) {
  const profile = await owner();
  const id = parseInt(s(fd, 'id')) || 0;
  // the affiliate id in the condition means nobody can edit another person's listing
  const current = id ? await prisma.affiliateProduct.findFirst({ where: { id, affiliateId: profile.id } }) : null;
  if (id && !current) return { error: 'That product no longer exists.' };
  const name = s(fd, 'name');
  const url = productUrl(s(fd, 'url'));
  const description = s(fd, 'description');
  const price = s(fd, 'price');
  const category = s(fd, 'category');
  if (!name || name.length > 150) return { error: 'Enter a product name of up to 150 letters.' };
  if (!url) return { error: 'Enter the full link of the product on the other website, such as https://www.amazon.com/dp/…' };
  if (description.length > 500) return { error: 'The description can be up to 500 letters.' };
  if (price.length > 40) return { error: 'The price can be up to 40 characters.' };
  if (category.length > 40) return { error: 'The category can be up to 40 letters.' };
  const link = s(fd, 'imageUrl');
  if (link && !link.startsWith('/uploads/') && !(link.startsWith('https://') && productUrl(link))) return { error: 'A picture link must start with https://' };
  const upload = await saveAffiliateImage(fd.get('photo'));
  if (upload.error) return { error: upload.error };
  // "/uploads/…" is only kept if it is already this listing's own picture
  const typed = link.startsWith('/uploads/') && link !== current?.image ? '' : link;
  const image = upload.path || (fd.get('removeImage') === 'on' ? null : typed || null);

  const data = { name, url, description: description || null, price: price || null, category: category || null, image, isVisible: fd.get('isVisible') === 'on' };
  if (current) await prisma.affiliateProduct.update({ where: { id: current.id }, data });
  else {
    if ((await prisma.affiliateProduct.count({ where: { affiliateId: profile.id } })) >= MAX_PRODUCTS) return { error: `You can list up to ${MAX_PRODUCTS} products.` };
    await prisma.affiliateProduct.create({ data: { ...data, affiliateId: profile.id } });
  }
  done(current ? 'updated' : 'added');
}

export async function deleteItem(fd) {
  const profile = await owner();
  await prisma.affiliateProduct.deleteMany({ where: { id: parseInt(s(fd, 'id')) || 0, affiliateId: profile.id } });
  done('deleted');
}
