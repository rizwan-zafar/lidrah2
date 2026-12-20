import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUser } from '@/lib/auth';
import { guestRateLimited, rememberGuestOrder } from '@/lib/guest';
import { imgs } from '@/lib/utils';
import { getCountry } from '@/lib/country';
import { availableProducts, currencyFor, isHome, isProductAvailable, localize } from '@/lib/availability';
import { needsVerification } from '@/lib/verify';
import { queueOrderEmail } from '@/lib/emails';
import { ADDRESS_LIMITS, US_NAME, checkForeignAddress, isUS } from '@/lib/address';
import { createPaymentSession, releaseOrder, siteUrl, stripeEnabled, sweepAbandoned } from '@/lib/payments';

export async function POST(req) {
  // customers can order with an account or as a guest
  const user = await getUser();
  if (user && needsVerification(user)) return NextResponse.json({ error: 'Please confirm your email address before ordering', verify: true }, { status: 403 });

  const body = await req.json();
  const { name, phone, address, city, notes, items } = body;
  // a signed-in customer always uses the account's address, a guest types their own
  const email = user ? user.email : String(body.email || '').trim().toLowerCase().slice(0, 190);
  if (!user) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
    if (guestRateLimited(ip)) return NextResponse.json({ error: 'Too many orders from this connection. Please try again later or message us on WhatsApp.' }, { status: 429 });
  }
  if (!name || !phone || !address || !city) return NextResponse.json({ error: 'Please fill in all required fields' }, { status: 400 });
  if (!Array.isArray(items) || items.length === 0) return NextResponse.json({ error: 'Your cart is empty' }, { status: 400 });

  // Re-price everything from the database; never trust client prices.
  const country = await getCountry();
  // visitors in Pakistan order within Pakistan; everyone else says where to deliver
  const part = (key) => String(body[key] || '').trim().slice(0, ADDRESS_LIMITS[key]);
  const deliverTo = isHome(country) ? 'Pakistan' : isUS(part('country')) ? US_NAME : part('country');
  if (!deliverTo) return NextResponse.json({ error: 'Please enter your country' }, { status: 400 });
  // second line, state and ZIP are kept only for orders abroad
  const extra = isHome(country)
    ? { address2: null, state: null, postalCode: null }
    : { address2: part('address2') || null, state: (isUS(deliverTo) ? part('state').toUpperCase() : part('state')) || null, postalCode: part('postalCode') || null };
  const wrong = isHome(country) ? '' : checkForeignAddress({ ...extra, country: deliverTo });
  if (wrong) return NextResponse.json({ error: wrong }, { status: 400 });
  // decided here, never by the browser: cash on delivery in Pakistan, card payment everywhere else
  const byCard = !isHome(country);
  if (byCard) {
    if (!stripeEnabled()) return NextResponse.json({ error: 'Card payment is not available yet. Please order on WhatsApp.' }, { status: 503 });
    await sweepAbandoned();
  }
  const notAvailable = (ids) =>
    NextResponse.json({ error: 'An item in your cart is not available. Please review your cart and try again.', unavailable: ids }, { status: 400 });
  const lines = [];
  for (const it of items) {
    const product = await prisma.product.findUnique({ where: { id: Number(it.productId) }, include: { variants: true, category: true } });
    // same message for "missing" and "wrong country", so restricted products are not revealed
    if (!product || !product.isActive || !isProductAvailable(product, country)) return notAvailable([Number(it.productId)]);
    const variant = product.variants.find((v) => v.size === it.size);
    const qty = Math.max(1, parseInt(it.qty) || 1);
    if (!variant || variant.stock < qty) {
      const label = [product.name, product.color].filter(Boolean).join(', ');
      const err = product.hasSizes === false ? `${label} is out of stock` : `${label} (size ${it.size}) is out of stock`;
      return NextResponse.json({ error: err }, { status: 400 });
    }
    lines.push({ product: localize(product, country), variant, qty });
  }

  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const shipping = 0; // delivery is free in every market
  const orderNo = 'LD' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 90 + 10);

  if (byCard && subtotal < 50) return NextResponse.json({ error: 'The order total is too small for card payment' }, { status: 400 });

  const productIds = [...new Set(lines.map((l) => l.product.id))];
  const order = await prisma.$transaction(async (tx) => {
    // check again at the moment of writing, in case an admin changed availability meanwhile
    const allowed = await tx.product.count({ where: availableProducts(country, { id: { in: productIds } }) });
    if (allowed !== productIds.length) return null;
    const created = await tx.order.create({
      data: {
        orderNo, userId: user ? user.id : null, name, email, phone, address, city, ...extra, notes: notes || null,
        subtotal, shipping, total: subtotal + shipping, paymentMethod: byCard ? 'STRIPE' : 'COD',
        currency: currencyFor(country), country: deliverTo,
        items: {
          create: lines.map((l) => ({
            productId: l.product.id, size: l.variant.size,
            name: l.product.color ? `${l.product.name} (${l.product.color})` : l.product.name,
            price: l.product.price, qty: l.qty, image: imgs(l.product)[0],
          })),
        },
      },
      include: { items: true },
    });
    for (const l of lines) {
      await tx.variant.update({ where: { id: l.variant.id }, data: { stock: { decrement: l.qty } } });
    }
    return created;
  });

  if (!order) return notAvailable(productIds);
  // a guest can open this order again from the same browser
  if (!user) await rememberGuestOrder(order.orderNo);
  // remember the delivery details for next time; the order stands even if this fails
  if (user) await prisma.user
    .update({ where: { id: user.id }, data: { phone, address, city, ...extra, country: deliverTo } })
    .catch((error) => console.error(`Could not save delivery details for ${order.orderNo}: ${error.message}`));
  if (!byCard) {
    queueOrderEmail(order.id, 'placed'); // card orders are emailed once the payment arrives
    return NextResponse.json({ ok: true, orderNo: order.orderNo });
  }

  try {
    const session = await createPaymentSession(order, siteUrl(req));
    await prisma.order.update({ where: { id: order.id }, data: { stripeSessionId: session.id } });
    return NextResponse.json({ ok: true, orderNo: order.orderNo, url: session.url });
  } catch (error) {
    console.error(`Stripe could not start payment for ${order.orderNo}: ${error.message}`);
    await releaseOrder(order.id);
    return NextResponse.json({ error: 'We could not open the payment page. Please try again.' }, { status: 502 });
  }
}
