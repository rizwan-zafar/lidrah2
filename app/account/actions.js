'use server';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';

const s = (fd, k) => String(fd.get(k) ?? '');
const fail = (message) => redirect(`/account?error=${encodeURIComponent(message)}`);
const done = (saved) => {
  revalidatePath('/', 'layout');
  redirect(`/account?saved=${saved}`);
};

// Both actions change only the signed-in user's own record. The email address is the login, so it stays as is.
export async function updateProfile(fd) {
  const user = await requireUser();
  const name = s(fd, 'name').trim();
  if (!name) fail('Enter your name.');
  // optional details and their longest allowed length
  const limits = { phone: 30, address: 500, city: 100, country: 60 };
  const details = {};
  for (const [field, max] of Object.entries(limits)) {
    const value = s(fd, field).trim();
    if (value.length > max) fail(`That ${field} is too long.`);
    details[field] = value || null;
  }
  if (name.length > 100) fail('That name is too long.');
  await prisma.user.update({ where: { id: user.id }, data: { name, ...details } });
  done('profile');
}

export async function changePassword(fd) {
  const user = await requireUser();
  const next = s(fd, 'password');
  if (next.length < 6) fail('The new password needs at least 6 characters.');
  if (next !== s(fd, 'confirm')) fail('The two new passwords do not match.');
  const row = await prisma.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(s(fd, 'current'), row.passwordHash))) fail('Your current password is not correct.');
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 10) } });
  done('password');
}
