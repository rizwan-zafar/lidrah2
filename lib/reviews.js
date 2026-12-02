// Product ratings and reviews. They are typed in by the shop from feedback customers really gave,
// so every review says where it came from.
import { prisma } from './prisma';

export const SOURCES = { whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook', etsy: 'Etsy', email: 'Email', phone: 'Phone call', store: 'In store' };

// All colours of a product share their reviews (colours are the products with the same name and gender).
// Returns { ready, reviews, count, average }. ready is false if the Review table has not been created yet.
export async function productReviews(product, { includeHidden = false } = {}) {
  try {
    const reviews = await prisma.review.findMany({
      where: { product: { is: { name: product.name, gender: product.gender } }, ...(!includeHidden && { isVisible: true }) },
      include: { product: { select: { color: true } } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
    const shown = reviews.filter((r) => r.isVisible);
    const average = shown.length ? Math.round((shown.reduce((s, r) => s + r.rating, 0) / shown.length) * 10) / 10 : 0;
    return { ready: true, reviews, count: shown.length, average };
  } catch (error) {
    // a missing database step must not break product pages
    console.error(`Reviews could not be read: ${error.message.split('\n').pop()}`);
    return { ready: false, reviews: [], count: 0, average: 0 };
  }
}
