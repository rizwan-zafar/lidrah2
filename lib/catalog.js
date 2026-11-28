import { prisma } from './prisma';
import { availableProducts } from './availability';

// Products sharing a name are colour options of each other. Attaches them as `colours`.
export async function withColours(products, country) {
  if (!products.length) return products;
  const all = await prisma.product.findMany({
    where: availableProducts(country, { name: { in: [...new Set(products.map((p) => p.name))] } }),
    select: { id: true, name: true, slug: true, color: true, images: true, gender: true },
    orderBy: { id: 'asc' },
  });
  return products.map((p) => ({ ...p, colours: all.filter((s) => s.name === p.name && s.gender === p.gender) }));
}
