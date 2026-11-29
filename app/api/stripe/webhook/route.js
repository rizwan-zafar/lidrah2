// Stripe calls this address when a payment succeeds, fails or times out.
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { markPaid, releaseOrder, stripe, stripeEnabled } from '@/lib/payments';

export async function POST(req) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !stripeEnabled()) return NextResponse.json({ error: 'Card payments are not set up' }, { status: 503 });

  const raw = await req.text();
  let event;
  try {
    // proves the message really comes from Stripe
    event = stripe().webhooks.constructEvent(raw, req.headers.get('stripe-signature') || '', secret);
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  const session = event.data.object;
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    await markPaid(session);
  } else if (event.type === 'checkout.session.expired' || event.type === 'checkout.session.async_payment_failed') {
    const order = await prisma.order.findUnique({ where: { stripeSessionId: session.id } });
    if (order) await releaseOrder(order.id);
  }
  return NextResponse.json({ received: true });
}
