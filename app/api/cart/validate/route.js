import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCountry } from '@/lib/country';
import { availableProducts, currencyFor, localize } from '@/lib/availability';

// Tells the cart which of its products this visitor may not buy, and today's price of the others.
export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.ids)) return NextResponse.json({ error: 'ids must be a list' }, { status: 400 });
  const ids = [...new Set(body.ids.map(Number))].filter((id) => Number.isInteger(id) && id > 0 && id <= 2147483647).slice(0, 100);

  const country = await getCountry();
  const found = await prisma.product.findMany({ where: availableProducts(country, { id: { in: ids } }) });
  const prices = Object.fromEntries(found.map((p) => [p.id, localize(p, country).price]));
  return NextResponse.json({ unavailable: ids.filter((id) => !(id in prices)), prices, currency: currencyFor(country) });
}
