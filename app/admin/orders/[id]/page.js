import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { money } from '@/lib/utils';
import { updateOrderStatus } from '../../actions';

export default async function AdminOrder(props) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const o = await prisma.order.findUnique({ where: { id: parseInt(params.id) }, include: { items: true } });
  if (!o) notFound();
  const card = o.paymentMethod === 'STRIPE';
  const paid = o.paymentStatus === 'PAID';
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl">Order {o.orderNo}</h1>
      <p className="mt-1 text-sm text-neutral-500">{o.createdAt.toLocaleString('en-GB')} · {card ? 'Card (Stripe)' : 'Cash on delivery'}</p>
      {searchParams?.error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{searchParams.error}</p>}
      {card && (
        <p className={`mt-4 rounded-xl p-3 text-sm ${paid && o.status !== 'CANCELLED' ? 'bg-green-50 text-green-800' : 'bg-amber-50 text-amber-900'}`}>
          {!paid ? 'NOT PAID. Do not ship this order.'
            : o.status === 'CANCELLED' ? 'Paid but cancelled. Refund the customer in your Stripe dashboard.'
            : `Paid on ${o.paidAt?.toLocaleString('en-GB')}.`}
          {o.stripeSessionId && <span className="mt-1 block break-all text-xs opacity-70">Stripe reference: {o.stripeSessionId}</span>}
        </p>
      )}

      <form action={updateOrderStatus} className="mt-6 flex items-center gap-3">
        <input type="hidden" name="id" value={o.id} />
        <select name="status" defaultValue={o.status} className="input max-w-xs">
          {['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="btn">Update status</button>
      </form>

      <div className="mt-8 grid gap-6 text-sm sm:grid-cols-2">
        <div className="border p-4"><h3 className="mb-2 text-lg">Customer</h3><p>{o.name}</p><p>{o.email}</p><p>{o.phone}</p></div>
        <div className="border p-4"><h3 className="mb-2 text-lg">Ship to</h3><p>{o.address}</p><p>{o.city}, {o.country}</p>{o.notes && <p className="mt-2 text-neutral-500">Note: {o.notes}</p>}</div>
      </div>

      <table className="mt-8 w-full text-left text-sm">
        <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2">Item</th><th>Size</th><th>Qty</th><th className="text-right">Price</th></tr></thead>
        <tbody>
          {o.items.map((i) => (
            <tr key={i.id} className="border-b"><td className="py-2">{i.name}</td><td>{i.size}</td><td>{i.qty}</td><td className="text-right">{money(i.price * i.qty, o.currency)}</td></tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 space-y-1 text-right text-sm">
        <p>Subtotal: {money(o.subtotal, o.currency)}</p><p>Shipping: {money(o.shipping, o.currency)}</p><p className="text-base font-semibold">Total: {money(o.total, o.currency)}</p>
      </div>
    </div>
  );
}
