// The "Shop by category" tiles on the home page, chosen in Admin > Categories & Collections.
// Saved as an ordered list such as ["category:3","collection:1"], by id so that renaming changes nothing.
import { prisma } from './prisma';
import { imgs } from './utils';
import { availableProducts, categoryWhere } from './availability';

export const TILES_KEY = 'home.tiles';
export const MAX_TILES = 8; // keep in step with app/admin/categories/tile-limit.js
// what was shown before the tiles became editable
const DEFAULT = [['category', 'sneakers'], ['category', 'casual'], ['category', 'formal'], ['collection', 'xceed']];

export const isTileRef = (v) => /^(category|collection):\d{1,9}$/.test(v);

// Returns { ready, custom, refs }. ready is false if the Setting table has not been created yet.
export async function readTileRefs() {
  let ready = true;
  try {
    const row = await prisma.setting.findUnique({ where: { key: TILES_KEY } });
    if (row) {
      const refs = JSON.parse(row.value);
      if (Array.isArray(refs)) return { ready, custom: true, refs: refs.filter(isTileRef).slice(0, MAX_TILES) };
    }
  } catch (error) {
    ready = false;
    console.error(`Home page tiles could not be read: ${error.message.split('\n').pop()}`);
  }
  const [categories, collections] = await Promise.all([
    prisma.category.findMany({ where: { slug: { in: DEFAULT.filter((d) => d[0] === 'category').map((d) => d[1]) } } }),
    prisma.collection.findMany({ where: { slug: { in: DEFAULT.filter((d) => d[0] === 'collection').map((d) => d[1]) } } }),
  ]);
  const found = DEFAULT.map(([type, slug]) => {
    const row = (type === 'category' ? categories : collections).find((x) => x.slug === slug);
    return row && `${type}:${row.id}`;
  });
  return { ready, custom: false, refs: found.filter(Boolean) };
}

// The tiles a visitor sees, in the chosen order. Categories closed to their country are left out.
export async function homeTiles(country) {
  const { refs } = await readTileRefs();
  const ids = (type) => refs.filter((r) => r.startsWith(`${type}:`)).map((r) => Number(r.split(':')[1]));
  const [categories, collections] = await Promise.all([
    prisma.category.findMany({ where: { id: { in: ids('category') }, ...categoryWhere(country) } }),
    prisma.collection.findMany({ where: { id: { in: ids('collection') } } }),
  ]);
  const tiles = refs
    .map((ref) => {
      const [type, id] = ref.split(':');
      const row = (type === 'category' ? categories : collections).find((x) => x.id === Number(id));
      return row && { type, id: row.id, slug: row.slug, name: row.name, image: row.image };
    })
    .filter(Boolean);
  // a tile without its own picture borrows the newest product photo
  return Promise.all(
    tiles.map(async (t) => {
      if (t.image) return t;
      const inside = t.type === 'category' ? { categoryId: t.id } : { collections: { some: { id: t.id } } };
      const product = await prisma.product.findFirst({ where: availableProducts(country, inside), orderBy: { id: 'desc' }, select: { images: true } });
      return { ...t, image: product ? imgs(product)[0] : '/placeholder.svg' };
    })
  );
}
