'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { AUTO_APPROVE_KEY } from '@/lib/affiliate';

const s = (fd, k) => String(fd.get(k) ?? '').trim();
const n = (fd, k) => parseInt(s(fd, k)) || 0;
const done = (path) => {
  revalidatePath('/', 'layout');
  redirect(path);
};

export async function setAffiliateStatus(fd) {
  await requireAdmin();
  const status = s(fd, 'status');
  if (['APPROVED', 'SUSPENDED'].includes(status)) await prisma.affiliateProfile.updateMany({ where: { id: n(fd, 'id') }, data: { status } });
  done(`/admin/affiliates?saved=${status.toLowerCase()}`);
}

// removes the affiliate page and its listings; the person's shop account stays
export async function deleteAffiliate(fd) {
  await requireAdmin();
  await prisma.affiliateProfile.deleteMany({ where: { id: n(fd, 'id') } });
  done('/admin/affiliates?saved=deleted');
}

export async function setItemRemoved(fd) {
  await requireAdmin();
  const item = await prisma.affiliateProduct.findUnique({ where: { id: n(fd, 'id') } });
  if (!item) done('/admin/affiliates');
  await prisma.affiliateProduct.update({ where: { id: item.id }, data: { removedByAdmin: s(fd, 'removed') === '1' } });
  done(`/admin/affiliates/${item.affiliateId}`);
}

export async function saveApproval(fd) {
  await requireAdmin();
  const value = fd.get('auto') === 'on' ? '1' : '0';
  await prisma.setting.upsert({ where: { key: AUTO_APPROVE_KEY }, update: { value }, create: { key: AUTO_APPROVE_KEY, value } });
  done('/admin/affiliates?saved=setting');
}
