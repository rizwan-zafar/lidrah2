'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { MAX_TILES, TILES_KEY, isTileRef } from '@/lib/home-tiles';

export async function saveTiles(fd) {
  await requireAdmin();
  const refs = [...new Set(fd.getAll('tile').map(String).filter(isTileRef))].slice(0, MAX_TILES);
  const value = JSON.stringify(refs);
  await prisma.setting.upsert({ where: { key: TILES_KEY }, update: { value }, create: { key: TILES_KEY, value } });
  revalidatePath('/', 'layout');
  redirect('/admin/categories?tiles=saved');
}
