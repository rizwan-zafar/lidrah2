import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { money } from '@/lib/utils';
import { isOneSize, sizeLabel } from '@/lib/sizes';
import { updateOrderStatus } from '../../actions';
import { mailEnabled } from '@/lib/mail';
import { addressLines } from '@/lib/address';
import Link from 'next/link';
import ConfirmButton from '@/components/ConfirmButton';
import { deleteOrder, updateOrder } from '../../manage';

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
      {searchParams?.saved === 'order' && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">Order saved.</p>}
      {card && (
        <p className={`mt-4 rounded-xl p-3 text-sm ${paid && o.status !== 'CANCELLED' ? 'bg-green-50 text-green-800' : 'bg-amber-50 text-amber-900'}`}>
          {!paid ? 'NOT PAID. Do not ship this order.'
            : o.status === 'CANCELLED' ? 'Paid but cancelled. Refund the customer in your Stripe dashboard.'
            : `Paid on ${o.paidAt?.toLocaleString('en-GB')}.`}
          {o.stripeSessionId && <span className="mt-1 block break-all text-xs opacity-70">Stripe reference: {o.stripeSessionId}</span>}
        </p>
      )}

      <form action={updateOrderStatus} className="mt-6 flex flex-wrap items-center gap-3">
        <input type="hidden" name="id" value={o.id} />
        <select name="status" defaultValue={o.status} className="input max-w-xs">
          {['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="btn">Update status</button>
      </form>
      <p className="mt-2 text-xs text-neutral-500">
        {mailEnabled() ? `A change of status is emailed to ${o.email}.` : 'Email is not set up, so the customer is not told about status changes.'}
      </p>

      <div className="mt-8 grid gap-6 text-sm sm:grid-cols-2">
        <div className="border p-4"><h3 className="mb-2 text-lg">Customer</h3><p>{o.name}</p><p>{o.email}</p><p>{o.phone}</p>{o.userId && <Link href={`/admin/customers/${o.userId}`} className="mt-2 inline-block text-brand-accent underline">View customer</Link>}</div>
        <div className="border p-4"><h3 className="mb-2 text-lg">Ship to</h3>{addressLines(o).map((line, i) => <p key={i}>{line}</p>)}{o.notes && <p className="mt-2 text-neutral-500">Note: {o.notes}</p>}</div>
      </div>

      <div className="mt-8 overflow-x-auto">
        <table className="atable w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2">Item</th><th>Size</th><th>Qty</th><th className="text-right">Price</th></tr></thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.id} className="border-b"><td className="atitle py-2">{i.name}</td><td data-label="Size">{isOneSize(i.size) ? '—' : sizeLabel(i.size)}</td><td data-label="Qty">{i.qty}</td><td data-label="Price" className="text-right">{money(i.price * i.qty, o.currency)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 space-y-1 text-right text-sm">
        <p>Subtotal: {money(o.subtotal, o.currency)}</p><p>Shipping: {money(o.shipping, o.currency)}</p><p className="text-base font-semibold">Total: {money(o.total, o.currency)}</p>
      </div>

      <details id="edit" className="mt-8 border p-4">
        <summary className="cursor-pointer text-sm font-semibold">Edit delivery details</summary>
        <form key={[o.name, o.phone, o.address, o.address2, o.city, o.state, o.postalCode, o.country, o.notes].join('|')} action={updateOrder} className="mt-4 grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={o.id} />
          <div><label className="label" htmlFor="name">Name</label><input id="name" required maxLength={100} name="name" defaultValue={o.name} className="input" /></div>
          <div><label className="label" htmlFor="phone">Phone</label><input id="phone" required maxLength={30} name="phone" defaultValue={o.phone} className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="address">Address</label><input id="address" required maxLength={500} name="address" defaultValue={o.address} className="input" /></div>
          <div><label className="label" htmlFor="city">City</label><input id="city" required maxLength={100} name="city" defaultValue={o.city} className="input" /></div>
          <div><label className="label" htmlFor="address2">Apartment, suite, unit</label><input id="address2" maxLength={120} name="address2" defaultValue={o.address2 || ''} className="input" /></div>
          <div><label className="label" htmlFor="state">State / Province</label><input id="state" maxLength={60} name="state" defaultValue={o.state || ''} className="input" /></div>
          <div><label className="label" htmlFor="postalCode">ZIP / Postal code</label><input id="postalCode" maxLength={20} name="postalCode" defaultValue={o.postalCode || ''} className="input" /></div>
          <div><label className="label" htmlFor="country">Country</label><input id="country" required maxLength={60} name="country" defaultValue={o.country} className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="notes">Notes</label><textarea id="notes" rows={3} maxLength={2000} name="notes" defaultValue={o.notes || ''} className="input" /></div>
          <div className="sm:col-span-2"><button className="btn">Save order</button></div>
        </form>
      </details>

      <form action={deleteOrder} className="mt-6">
        <input type="hidden" name="id" value={o.id} />
        <ConfirmButton message={`Delete order ${o.orderNo} for good?${paid ? ' It was paid by card: deleting it does not refund the money.' : ''}`}>Delete this order</ConfirmButton>
        <p className="mt-1 text-xs text-neutral-500">Stock is returned if the order is pending or confirmed. The customer is not emailed.</p>
      </form>
    </div>
  );
}
