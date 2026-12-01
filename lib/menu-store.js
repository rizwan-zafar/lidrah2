// Server-side: the menu saved in the admin panel, or the built-in one.
import { cache } from 'react';
import { prisma } from './prisma';
import { NAV } from './nav';
import { MENU_KEY, cleanMenu } from './menu';

// Returns { ready, custom, menu }. ready is false if the Setting table has not been created yet.
export const readMenu = cache(async () => {
  try {
    const row = await prisma.setting.findUnique({ where: { key: MENU_KEY } });
    if (row) {
      const saved = cleanMenu(JSON.parse(row.value));
      if (saved.menu) return { ready: true, custom: true, menu: saved.menu };
      console.error(`The saved menu is not usable: ${saved.error}`);
    }
    return { ready: true, custom: false, menu: NAV };
  } catch (error) {
    // never let the menu take the website down
    console.error(`The menu could not be read: ${error.message.split('\n').pop()}`);
    return { ready: false, custom: false, menu: NAV };
  }
});
