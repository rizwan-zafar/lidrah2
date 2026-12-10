// Card payments through Stripe Checkout, for orders from outside Pakistan.
// Card details are typed on Stripe's own page and never reach this server.
//
// Rule: an order counts as paid only when Stripe itself says so (signed webhook, or a direct check).
import Stripe from 'stripe';
import { prisma } from './prisma';
import { siteUrl } from './site';
import { itemNameWithSize } from './sizes';
import { queueOrderEmail } from './emails';

export { siteUrl };

// The live site needs the webhook secret too, otherwise payments could go unrecorded.
export const stripeEnabled = () =>
  !!process.env.STRIPE_SECRET_KEY &&
  (process.env.NODE_ENV !== 'production' || (!!process.env.STRIPE_WEBHOOK_SECRET && !!siteUrl()));

export function stripe() {
  // STRIPE_API_BASE is only for the automated tests, and only ever accepted for this machine
  const local = (process.env.STRIPE_API_BASE || '').match(/^http:\/\/(127\.0\.0\.1|localhost):(\d+)$/);
  return new Stripe(process.env.STRIPE_SECRET_KEY, local ? { host: local[1], port: Number(local[2]), protocol: 'http', maxNetworkRetries: 0 } : {});
}

// order amounts for USD are already in cents, which is what Stripe expects
export const createPaymentSession = (order, base) =>
  stripe().checkout.sessions.create(
    {
      mode: 'payment',
      client_reference_id: order.orderNo,
      customer_email: order.email,
      metadata: { orderNo: order.orderNo },
      payment_intent_data: { description: `Lidrah order ${order.orderNo}`, metadata: { orderNo: order.orderNo } },
      line_items: order.items.map((i) => ({
        quantity: i.qty,
        price_data: { currency: order.currency.toLowerCase(), unit_amount: i.price, product_data: { name: itemNameWithSize(i.name, i.size) } },
      })),
      // the stock is held while the customer pays; Stripe's shortest limit is 30 minutes
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      success_url: `${base}/order/${order.orderNo}`,
      cancel_url: `${base}/checkout?cancelled=${order.orderNo}`,
    },
    { idempotencyKey: `order-${order.orderNo}` }
  );

// Records a payment. Safe to call any number of times for the same session.
export async function markPaid(session) {
  if (session.payment_status !== 'paid') return false;
  const order = await prisma.order.findUnique({ where: { stripeSessionId: session.id } });
  if (!order) return false;
  if (session.amount_total !== order.total || String(session.currency).toUpperCase() !== order.currency) {
    console.error(`Payment for order ${order.orderNo} does not match: ${session.amount_total} ${session.currency}`);
    return false;
  }
  const { count } = await prisma.order.updateMany({ where: { id: order.id, paymentStatus: 'UNPAID' }, data: { paymentStatus: 'PAID', paidAt: new Date() } });
  // a cancelled order stays cancelled; the admin sees it was paid and can refund it
  if (count) {
    await prisma.order.updateMany({ where: { id: order.id, status: 'PENDING' }, data: { status: 'CONFIRMED' } });
    queueOrderEmail(order.id, 'paid'); // only the call that recorded the payment sends it
  }
  return true;
}

// Cancels an unpaid card order and puts its stock back, exactly once.
export const releaseOrder = (id) =>
  prisma.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id, paymentMethod: 'STRIPE', paymentStatus: 'UNPAID', status: { not: 'CANCELLED' } },
      data: { status: 'CANCELLED' },
    });
    if (!count) return false;
    const items = await tx.orderItem.findMany({ where: { orderId: id } });
    for (const it of items) {
      if (it.productId) await tx.variant.updateMany({ where: { productId: it.productId, size: it.size }, data: { stock: { increment: it.qty } } });
    }
    return true;
  });

// Asks Stripe what happened to an unpaid order and updates it. Returns the Stripe session.
export async function syncOrder(order) {
  if (!order.stripeSessionId) return null;
  const session = await stripe().checkout.sessions.retrieve(order.stripeSessionId);
  if (session.payment_status === 'paid') await markPaid(session);
  else if (session.status === 'expired') await releaseOrder(order.id);
  return session;
}

// The customer or admin gives up on an order: close the payment page first, so it cannot be paid afterwards.
export async function cancelPayment(order) {
  if (order.stripeSessionId) {
    if (!stripeEnabled()) return false;
    let session = await syncOrder(order);
    if (session.status === 'open') session = await stripe().checkout.sessions.expire(session.id);
    // "complete" means paid, or a bank payment still being processed
    if (session.status !== 'expired') return false;
  }
  await releaseOrder(order.id);
  return true;
}

// Safety net if a webhook never arrived: settle old unpaid orders so their stock is not held for ever.
export async function sweepAbandoned() {
  const old = await prisma.order.findMany({
    where: { paymentMethod: 'STRIPE', paymentStatus: 'UNPAID', status: { not: 'CANCELLED' }, createdAt: { lt: new Date(Date.now() - 40 * 60 * 1000) } },
    take: 5,
  });
  for (const o of old) {
    try {
      if (o.stripeSessionId) await syncOrder(o);
      else await releaseOrder(o.id);
    } catch (error) {
      console.error(`Could not check order ${o.orderNo}: ${error.message}`);
    }
  }
}
