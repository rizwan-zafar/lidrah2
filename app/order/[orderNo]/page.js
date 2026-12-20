import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getUser } from '@/lib/auth';
import { guestOwnsOrder } from '@/lib/guest';
import { money } from '@/lib/utils';
import { lineItemLabel } from '@/lib/sizes';
import { stripeEnabled, syncOrder } from '@/lib/payments';
import { addressLines } from '@/lib/address';
import ClearPaidCart from './ClearPaidCart';

export const metadata = { title: 'Your order' };

export default async function OrderPage(props) {
  const { orderNo } = await props.params;
  const user = await getUser();
  const guest = !user && (await guestOwnsOrder(orderNo));
  if (!user && !guest) redirect(`/account/login?next=${encodeURIComponent(`/order/${orderNo}`)}`);

  const find = () => prisma.order.findUnique({ where: { orderNo }, include: { items: true } });
  let o = await find();
  // an order holds personal details: only its customer and the admin may see it
  const allowed = o && (guest ? o.userId === null : o.userId === user.id || user.role === 'ADMIN');
  if (!allowed) notFound();

  const card = o.paymentMethod === 'STRIPE';
  let session = null;
  if (card && o.paymentStatus === 'UNPAID' && o.status !== 'CANCELLED' && stripeEnabled()) {
    try {
      session = await syncOrder(o);
      o = await find();
    } catch (error) {
      console.error(`Could not check order ${orderNo}: ${error.message}`);
    }
  }

  const paid = o.paymentStatus === 'PAID';
  const cancelled = o.status === 'CANCELLED';
  const waiting = card && !paid && !cancelled;
  const first = o.name.split(' ')[0];

  let title = `Thank you, ${first}!`;
  let message = 'has been received. Payment: cash on delivery.';
  if (card && paid) message = cancelled ? 'is cancelled. We received your payment and will contact you about the refund.' : 'is confirmed. Your card payment was received.';
  if (card && !paid) {
    title = cancelled ? 'Order cancelled' : 'Payment not completed';
    message = cancelled ? 'was cancelled because it was not paid.'
      : session?.status === 'complete' ? 'is waiting for your payment to clear.'
      : 'is not confirmed yet. Complete the payment to place it.';
  }
  if (!card && cancelled) { title = 'Order cancelled'; message = 'has been cancelled.'; }

  return (
    <div className="container-x max-w-2xl py-16">
      {card && paid && <ClearPaidCart orderNo={o.orderNo} />}
      <h1 className="text-4xl">{title}</h1>
      <p className="mt-2 text-neutral-600" role="status">Your order <strong>{o.orderNo}</strong> {message}</p>
      {waiting && session?.status === 'open' && session.url && <a href={session.url} className="btn mt-5">Complete payment</a>}
      <div className="mt-8 space-y-2 border p-6 text-sm">
        {o.items.map((i) => (
          <div key={i.id} className="flex justify-between"><span>{lineItemLabel(i.name, i.size, i.qty)}</span><span>{money(i.price * i.qty, o.currency)}</span></div>
        ))}
        <hr />
        <div className="flex justify-between"><span>Delivery</span><span>{o.shipping ? money(o.shipping, o.currency) : 'Free'}</span></div>
        <div className="flex justify-between font-semibold"><span>Total</span><span>{money(o.total, o.currency)}</span></div>
      </div>
      <div className="mt-6 text-sm text-neutral-600">
        <p>Delivering to:</p>
        <address className="not-italic">{[o.name, ...addressLines(o)].map((line, i) => <span key={i} className="block">{line}</span>)}</address>
      </div>
      <Link href="/collections/all" className="btn mt-8">Continue shopping</Link>
    </div>
  );
}
