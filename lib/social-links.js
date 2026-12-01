// Server-side: reads the saved social media links.
import { cache } from 'react';
import { prisma } from './prisma';
import { SOCIALS, settingKey, socialUrl } from './social';

// Returns { ready, values }. ready is false if the Setting table has not been created yet,
// so a missing database step never takes the website down.
export const readSocialSettings = cache(async () => {
  try {
    const rows = await prisma.setting.findMany({ where: { key: { in: SOCIALS.map((s) => settingKey(s.id)) } } });
    return { ready: true, values: Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  } catch (error) {
    console.error(`Social media links could not be read: ${error.message.split('\n').pop()}`);
    return { ready: false, values: {} };
  }
});

// only the networks that have a link
export async function getSocialLinks() {
  const { values } = await readSocialSettings();
  return SOCIALS.map((s) => ({ ...s, url: socialUrl(s, values[settingKey(s.id)]) })).filter((s) => s.url);
}
