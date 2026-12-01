'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { MENU_KEY, cleanMenu } from '@/lib/menu';

// Returns { error } so the editor keeps what was typed; redirects when saved.
export async function saveMenu(_state, fd) {
  await requireAdmin();
  let input;
  try {
    input = JSON.parse(String(fd.get('menu') || ''));
  } catch {
    return { error: 'The menu could not be read. Reload the page and try again.' };
  }
  const { menu, error } = cleanMenu(input);
  if (error) return { error };
  const value = JSON.stringify(menu);
  if (Buffer.byteLength(value) > 60000) return { error: 'The menu is too large. Remove some links.' };
  await prisma.setting.upsert({ where: { key: MENU_KEY }, update: { value }, create: { key: MENU_KEY, value } });
  revalidatePath('/', 'layout');
  redirect('/admin/menu?saved=1');
}

export async function resetMenu() {
  await requireAdmin();
  await prisma.setting.deleteMany({ where: { key: MENU_KEY } });
  revalidatePath('/', 'layout');
  redirect('/admin/menu?saved=reset');
}
