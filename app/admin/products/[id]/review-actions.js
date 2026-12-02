'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { SOURCES } from '@/lib/reviews';

const s = (fd, k) => String(fd.get(k) ?? '').trim();
const back = (productId, key, value) => {
  revalidatePath('/', 'layout');
  redirect(`/admin/products/${productId}?${key}=${encodeURIComponent(value)}#reviews`);
};

export async function addReview(fd) {
  await requireAdmin();
  const product = await prisma.product.findUnique({ where: { id: parseInt(s(fd, 'productId')) || 0 } });
  if (!product) redirect('/admin/products');
  const name = s(fd, 'name');
  const comment = s(fd, 'comment');
  const rating = Number(s(fd, 'rating'));
  const source = s(fd, 'source');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(s(fd, 'date')) ? new Date(`${s(fd, 'date')}T12:00:00`) : new Date();
  if (!name || name.length > 80) back(product.id, 'reviewError', 'Enter the customer’s name (at most 80 letters).');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) back(product.id, 'reviewError', 'Choose a rating from 1 to 5.');
  if (!comment || comment.length > 1000) back(product.id, 'reviewError', 'Write the review (at most 1000 letters).');
  if (!Object.hasOwn(SOURCES, source)) back(product.id, 'reviewError', 'Choose where the review came from.');
  if (isNaN(date) || date > new Date(Date.now() + 24 * 60 * 60 * 1000)) back(product.id, 'reviewError', 'The date cannot be in the future.');
  if (fd.get('genuine') !== 'on') back(product.id, 'reviewError', 'Confirm that a customer really gave this review.');
  await prisma.review.create({ data: { productId: product.id, name, rating, comment, source, createdAt: date } });
  back(product.id, 'review', 'added');
}

export async function changeReview(fd) {
  await requireAdmin();
  const review = await prisma.review.findUnique({ where: { id: parseInt(s(fd, 'id')) || 0 } });
  const page = parseInt(s(fd, 'productId')) || 0;
  if (!review) redirect(`/admin/products/${page}#reviews`);
  const what = s(fd, 'what');
  if (what === 'delete') await prisma.review.delete({ where: { id: review.id } });
  else await prisma.review.update({ where: { id: review.id }, data: { isVisible: what === 'show' } });
  back(page, 'review', what === 'delete' ? 'deleted' : what === 'show' ? 'shown' : 'hidden');
}
