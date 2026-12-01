// The website menu, edited in Admin > Menu. Until it is saved there, the built-in menu in lib/nav.js is used.
//
//   [{ label, href, sale, hidden, groups: [{ title, href, links: [[label, href]] }] }]

export const MENU_KEY = 'menu';
export const LIMITS = { items: 12, groups: 8, links: 20, label: 40, href: 300 };

// a page of this site ("/collections/men") or a full https address
const isLink = (v) => /^\/(?![/\\])[^\s\\]*$/.test(v) || /^https:\/\/[^\s/]+\.[^\s]+$/i.test(v);

// Checks and tidies a menu sent from the editor. Returns { menu } or { error }.
export function cleanMenu(input) {
  class Problem extends Error {}
  const fail = (message) => { throw new Problem(message); };
  const list = (value, max, what) => {
    if (!Array.isArray(value)) fail('The menu could not be read. Reload the page and try again.');
    if (value.length > max) fail(`Too many ${what} (at most ${max}).`);
    return value;
  };
  const text = (value, where) => {
    const t = String(value ?? '').trim();
    if (!t) fail(`Enter a name for ${where}.`);
    if (t.length > LIMITS.label) fail(`“${t.slice(0, 20)}…” is too long (at most ${LIMITS.label} letters).`);
    return t;
  };
  const link = (value, where) => {
    const t = String(value ?? '').trim();
    if (!t || t.length > LIMITS.href || !isLink(t)) fail(`The link for ${where} must start with / (for example /collections/men) or https://`);
    return t;
  };

  try {
    const menu = list(input, LIMITS.items, 'menu items').map((item) => {
      const label = text(item?.label, 'every menu item');
      return {
        label,
        href: link(item.href, `“${label}”`),
        sale: !!item.sale,
        hidden: !!item.hidden,
        groups: list(item.groups, LIMITS.groups, `columns under “${label}”`).map((g) => {
          const title = text(g?.title, `every column under “${label}”`);
          return {
            title,
            href: link(g.href, `the column “${title}” under “${label}”`),
            links: list(g.links, LIMITS.links, `links in “${title}”`).map((row) => {
              const name = text(row?.[0], `every link in “${title}” under “${label}”`);
              return [name, link(row?.[1], `“${name}” under “${label}”`)];
            }),
          };
        }),
      };
    });
    return { menu };
  } catch (error) {
    if (error instanceof Problem) return { error: error.message };
    throw error;
  }
}
