import { unlink } from 'fs/promises';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');

/** Basename of a managed upload, or null when the value must not be deleted. */
export function managedUploadBasename(stored) {
  if (typeof stored !== 'string') return null;
  const trimmed = stored.trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return null;

  const withoutQuery = trimmed.split('?')[0].split('#')[0];
  const marker = '/uploads/';
  const idx = withoutQuery.lastIndexOf(marker);
  if (idx === -1) return null;

  let segment = withoutQuery.slice(idx + marker.length);
  if (!segment) return null;
  try {
    segment = decodeURIComponent(segment);
  } catch {
    return null;
  }
  if (!segment || segment.includes('/') || segment.includes('\\') || segment.includes('..')) return null;

  const base = path.basename(segment);
  if (!base || base !== segment || base === '.' || base === '..') return null;
  return base;
}

/** Newline-separated product images, or a single category image. */
export function imageList(value) {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) return value.filter((item) => typeof item === 'string' && item.trim());
  if (typeof value !== 'string') return [];
  return value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
}

/** URLs present in `before` and absent from `after`. */
export function collectRemovedUploadPaths(before, after) {
  const afterSet = new Set(imageList(after));
  const removed = [];
  const seen = new Set();
  for (const url of imageList(before)) {
    if (afterSet.has(url) || seen.has(url)) continue;
    seen.add(url);
    removed.push(url);
  }
  return removed;
}

function resolvedUploadFile(storedPath) {
  const base = managedUploadBasename(storedPath);
  if (!base) return null;
  const root = path.resolve(UPLOAD_DIR);
  const file = path.resolve(root, base);
  const relative = path.relative(root, file);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return file;
}

/** Unlink a managed upload. Missing files and other errors do not throw. */
export async function deleteManagedUploadFile(storedPath) {
  const file = resolvedUploadFile(storedPath);
  if (!file) return;
  try {
    await unlink(file);
  } catch (error) {
    if (error && error.code === 'ENOENT') return;
    console.error('Failed to delete upload', storedPath, error);
  }
}

function usesImageLine(images, stored) {
  return imageList(images).includes(stored);
}

async function uploadStillReferenced(prisma, stored, ignore) {
  const categoryWhere = { image: stored };
  if (ignore.categoryId != null) categoryWhere.id = { not: ignore.categoryId };
  const singles = [
    prisma.category.findFirst({ where: categoryWhere, select: { id: true } }),
    prisma.collection.findFirst({ where: { image: stored }, select: { id: true } }),
    prisma.banner.findFirst({ where: { image: stored }, select: { id: true } }),
    prisma.blogPost.findFirst({ where: { image: stored }, select: { id: true } }),
    prisma.testimonial.findFirst({ where: { image: stored }, select: { id: true } }),
    prisma.affiliateProduct.findFirst({ where: { image: stored }, select: { id: true } }),
    prisma.orderItem.findFirst({ where: { image: stored }, select: { id: true } }),
  ];
  if ((await Promise.all(singles)).some(Boolean)) return true;

  const products = await prisma.product.findMany({
    where: {
      ...(ignore.productId != null ? { id: { not: ignore.productId } } : {}),
      images: { contains: stored },
    },
    select: { images: true },
  });
  return products.some((product) => usesImageLine(product.images, stored));
}

/**
 * Delete managed uploads that nothing else still stores.
 * `ignore.productId` / `ignore.categoryId` skip the record being updated or deleted.
 * A file stays while a product, category, collection, banner, blog, testimonial,
 * affiliate listing, or order line still points at it.
 * Failures are logged and never thrown.
 */
export async function releaseUploadPaths(prisma, paths, ignore = {}) {
  try {
    const unique = [];
    const seen = new Set();
    for (const stored of imageList(paths)) {
      if (seen.has(stored) || !managedUploadBasename(stored)) continue;
      seen.add(stored);
      unique.push(stored);
    }

    for (const stored of unique) {
      if (await uploadStillReferenced(prisma, stored, ignore)) continue;
      await deleteManagedUploadFile(stored);
    }
  } catch (error) {
    console.error('Failed to release uploads', error);
  }
}
