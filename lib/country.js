// Server-side helpers for the current visitor's country.
import { cache } from 'react';
import { headers } from 'next/headers';
import { prisma } from './prisma';
import { COUNTRY_HEADER, readCountry } from './geo-token';
import { UNKNOWN_COUNTRY, availableProducts, categoryWhere } from './availability';

// Missing or unsigned value (for example if the proxy did not run) counts as international.
export const getCountry = cache(async () => (await readCountry((await headers()).get(COUNTRY_HEADER)))?.country || UNKNOWN_COUNTRY);

// Slugs of categories this country may not see.
export const getHiddenCategories = cache(async (country) => {
  const rows = await prisma.category.findMany({ where: { NOT: categoryWhere(country) }, select: { slug: true } });
  return rows.map((r) => r.slug);
});

// Removes banners (or other managed links) that point at something unavailable.
export async function filterByLink(items, country) {
  const hidden = new Set(await getHiddenCategories(country));
  const target = (item, kind) => String(item.link || '').match(new RegExp(`^/${kind}/([^/?#]+)`))?.[1];
  const wanted = items.map((i) => target(i, 'products')).filter(Boolean);
  const visible = wanted.length
    ? new Set((await prisma.product.findMany({ where: availableProducts(country, { slug: { in: wanted } }), select: { slug: true } })).map((p) => p.slug))
    : new Set();
  return items.filter((item) => !hidden.has(target(item, 'collections')) && (!target(item, 'products') || visible.has(target(item, 'products'))));
}
