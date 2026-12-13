import { prisma } from '@/lib/prisma';

// Built at request time (never during the production build, which has no database).
export const dynamic = 'force-dynamic';

const base = (process.env.NEXT_PUBLIC_SITE_URL || 'https://lidrah.com').replace(/\/$/, '');

export default async function sitemap() {
  const [products, categories, collections, posts, pages] = await Promise.all([
    prisma.product.findMany({ where: { isActive: true }, select: { slug: true, createdAt: true } }),
    prisma.category.findMany({ select: { slug: true } }),
    prisma.collection.findMany({ select: { slug: true } }),
    prisma.blogPost.findMany({ where: { published: true }, select: { slug: true, createdAt: true } }),
    prisma.page.findMany({ select: { slug: true } }),
  ]);

  const staticRoutes = ['', '/collections/all', '/collections/new-arrivals', '/collections/best-sellers', '/collections/hand-made', '/blogs', '/stores'];

  const urls = [
    ...staticRoutes.map((r) => ({ url: `${base}${r || '/'}`, changeFrequency: 'weekly', priority: r === '' ? 1 : 0.7 })),
    ...categories.map((c) => ({ url: `${base}/collections/${c.slug}`, changeFrequency: 'weekly', priority: 0.8 })),
    ...collections.map((c) => ({ url: `${base}/collections/${c.slug}`, changeFrequency: 'weekly', priority: 0.6 })),
    ...products.filter((p) => p.slug !== 'handcrafted-leather-tote-bag-black-brown-brwon-905131').map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.createdAt, changeFrequency: 'weekly', priority: 0.9 })),
    ...posts.map((p) => ({ url: `${base}/blogs/${p.slug}`, lastModified: p.createdAt, changeFrequency: 'monthly', priority: 0.5 })),
    ...pages.map((p) => ({ url: `${base}/pages/${p.slug}`, changeFrequency: 'yearly', priority: 0.3 })),
  ];

  // A slug can exist as both a category and a collection; keep the first URL only.
  const seen = new Set();
  return urls.filter((u) => (seen.has(u.url) ? false : (seen.add(u.url), true)));
}
