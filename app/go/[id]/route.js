// Sends a visitor from an affiliate listing to the seller's page, and counts the click.
// Only links saved on a live page can be reached this way, so it cannot be used to redirect anywhere else.
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { productUrl } from '@/lib/affiliate';

export async function GET(_req, { params }) {
  const { id } = await params;
  const item = /^\d{1,9}$/.test(id)
    ? await prisma.affiliateProduct
        .findFirst({ where: { id: Number(id), isVisible: true, removedByAdmin: false, affiliate: { is: { status: 'APPROVED', user: { is: { blockedAt: null } } } } } })
        .catch(() => null)
    : null;
  const url = item && productUrl(item.url);
  if (!url) return new Response('This product is no longer available.', { status: 404 });
  await prisma.affiliateProduct.update({ where: { id: item.id }, data: { clicks: { increment: 1 } } }).catch(() => {});
  const res = NextResponse.redirect(url, 302);
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  return res;
}
