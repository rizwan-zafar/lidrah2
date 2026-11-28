import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { money } from '@/lib/utils';

export const metadata = { title: 'Order confirmed' };

export default async function OrderDone(props) {
  const params = await props.params;
  const o = await prisma.order.findUnique({ where: { orderNo: params.orderNo }, include: { items: true } });
  if (!o) notFound();
  return (
    <div className="container-x max-w-2xl py-16">
      <h1 className="text-4xl">Thank you, {o.name.split(' ')[0]}!</h1>
      <p className="mt-2 text-neutral-600">Your order <strong>{o.orderNo}</strong> has been received. Payment: cash on delivery.</p>
      <div className="mt-8 space-y-2 border p-6 text-sm">
        {o.items.map((i) => (
          <div key={i.id} className="flex justify-between"><span>{i.name} ({i.size}) × {i.qty}</span><span>{money(i.price * i.qty, o.currency)}</span></div>
        ))}
        <hr />
        <div className="flex justify-between"><span>Delivery</span><span>{o.shipping ? money(o.shipping, o.currency) : 'Free'}</span></div>
        <div className="flex justify-between font-semibold"><span>Total</span><span>{money(o.total, o.currency)}</span></div>
      </div>
      <p className="mt-6 text-sm text-neutral-600">Delivering to {o.address}, {o.city}, {o.country}.</p>
      <Link href="/collections/all" className="btn mt-8">Continue shopping</Link>
    </div>
  );
}
