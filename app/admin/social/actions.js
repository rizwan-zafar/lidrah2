'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { SOCIALS, settingKey, socialUrl } from '@/lib/social';

export async function saveSocial(fd) {
  await requireAdmin();
  const links = SOCIALS.map((s) => ({ key: settingKey(s.id), id: s.id, url: socialUrl(s, fd.get(s.id)) }));
  // check every box before changing anything
  const bad = links.find((l) => l.url === null);
  if (bad) redirect(`/admin/social?error=${bad.id}`);
  await prisma.$transaction(
    links.map(({ key, url }) =>
      url ? prisma.setting.upsert({ where: { key }, update: { value: url }, create: { key, value: url } }) : prisma.setting.deleteMany({ where: { key } })
    )
  );
  revalidatePath('/', 'layout');
  redirect('/admin/social?saved=1');
}
