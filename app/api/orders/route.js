import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUser } from '@/lib/auth';
import { imgs } from '@/lib/utils';
import { getCountry } from '@/lib/country';
import { availableProducts, currencyFor, isHome, isProductAvailable, localize } from '@/lib/availability';

export async function POST(req) {
  // only signed-in customers can order, checked here so it cannot be skipped
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please log in to place your order', login: true }, { status: 401 });

  const body = await req.json();
  const { name, email, phone, address, city, notes, items } = body;
  if (!name || !email || !phone || !address || !city) return NextResponse.json({ error: 'Please fill in all required fields' }, { status: 400 });
  if (!Array.isArray(items) || items.length === 0) return NextResponse.json({ error: 'Your cart is empty' }, { status: 400 });

  // Re-price everything from the database; never trust client prices.
  const country = await getCountry();
  // visitors in Pakistan order within Pakistan; everyone else says where to deliver
  const deliverTo = isHome(country) ? 'Pakistan' : String(body.country || '').trim().slice(0, 60);
  if (!deliverTo) return NextResponse.json({ error: 'Please enter your country' }, { status: 400 });
  const notAvailable = (ids) =>
    NextResponse.json({ error: 'An item in your cart is not available. Please review your cart and try again.', unavailable: ids }, { status: 400 });
  const lines = [];
  for (const it of items) {
    const product = await prisma.product.findUnique({ where: { id: Number(it.productId) }, include: { variants: true, category: true } });
    // same message for "missing" and "wrong country", so restricted products are not revealed
    if (!product || !product.isActive || !isProductAvailable(product, country)) return notAvailable([Number(it.productId)]);
    const variant = product.variants.find((v) => v.size === it.size);
    const qty = Math.max(1, parseInt(it.qty) || 1);
    if (!variant || variant.stock < qty) return NextResponse.json({ error: `${[product.name, product.color].filter(Boolean).join(', ')} (size ${it.size}) is out of stock` }, { status: 400 });
    lines.push({ product: localize(product, country), variant, qty });
  }

  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const shipping = 0; // delivery is free in every market
  const orderNo = 'LD' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 90 + 10);

  const productIds = [...new Set(lines.map((l) => l.product.id))];
  const order = await prisma.$transaction(async (tx) => {
    // check again at the moment of writing, in case an admin changed availability meanwhile
    const allowed = await tx.product.count({ where: availableProducts(country, { id: { in: productIds } }) });
    if (allowed !== productIds.length) return null;
    const created = await tx.order.create({
      data: {
        orderNo, userId: user.id, name, email, phone, address, city, notes: notes || null,
        subtotal, shipping, total: subtotal + shipping, paymentMethod: 'COD',
        currency: currencyFor(country), country: deliverTo,
        items: {
          create: lines.map((l) => ({
            productId: l.product.id, size: l.variant.size,
            name: l.product.color ? `${l.product.name} (${l.product.color})` : l.product.name,
            price: l.product.price, qty: l.qty, image: imgs(l.product)[0],
          })),
        },
      },
    });
    for (const l of lines) {
      await tx.variant.update({ where: { id: l.variant.id }, data: { stock: { decrement: l.qty } } });
    }
    return created;
  });

  if (!order) return notAvailable(productIds);
  return NextResponse.json({ ok: true, orderNo: order.orderNo });
}
