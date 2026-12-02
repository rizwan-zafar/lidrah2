import Link from 'next/link';
import AdminFilters from '@/components/AdminFilters';
import { readParams, words } from '@/lib/filters';
import Pagination from '@/components/Pagination';
import { pageInfo } from '@/lib/pagination';
import { prisma } from '@/lib/prisma';
import { money } from '@/lib/utils';
import ConfirmButton from '@/components/ConfirmButton';
import StatusBadge from '@/components/StatusBadge';
import { deleteOrder } from '../manage';

const STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const PAYMENTS = {
  cod: { paymentMethod: 'COD' },
  paid: { paymentMethod: 'STRIPE', paymentStatus: 'PAID' },
  unpaid: { paymentMethod: 'STRIPE', paymentStatus: 'UNPAID' },
};
// "2026-05-01" -> that day at midnight; anything else is ignored
const day = (text) => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text || '') ? new Date(`${text}T00:00:00`) : null;
  return date && !isNaN(date) ? date : null;
};

export default async function AdminOrders(props) {
  const sp = readParams(await props.searchParams);
  const status = STATUSES.includes(sp.status) ? sp.status : '';
  const from = day(sp.from);
  const to = day(sp.to);
  if (to) to.setDate(to.getDate() + 1); // include the whole of the last day
  const where = {
    AND: [
      ...words(sp.q).map((w) => ({ OR: ['orderNo', 'name', 'email', 'phone', 'city', 'country'].map((field) => ({ [field]: { contains: w } })) })),
      status ? { status } : {},
      PAYMENTS[sp.payment] || {},
      ['PKR', 'USD'].includes(sp.currency) ? { currency: sp.currency } : {},
      from ? { createdAt: { gte: from } } : {},
      to ? { createdAt: { lt: to } } : {},
    ],
  };
  const [found, total] = await Promise.all([prisma.order.count({ where }), prisma.order.count()]);
  const list = pageInfo(found, sp.page, 20);
  const orders = await prisma.order.findMany({ where, orderBy: { id: 'desc' }, include: { items: true }, skip: list.skip, take: list.perPage });
  return (
    <div>
      <h1 className="text-3xl">Orders ({found === total ? total : `${found} of ${total}`})</h1>
      {sp.error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{sp.error}</p>}
      {sp.saved === 'order-deleted' && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">Order deleted.</p>}
      <AdminFilters
        action="/admin/orders"
        values={{ ...sp, status }}
        search={{ name: 'q', placeholder: 'Search order no, name, email, phone, city' }}
        selects={[
          { name: 'status', label: 'All statuses', options: STATUSES.map((x) => [x, x[0] + x.slice(1).toLowerCase()]) },
          { name: 'payment', label: 'All payments', options: [['cod', 'Cash on delivery'], ['paid', 'Card: paid'], ['unpaid', 'Card: not paid']] },
          { name: 'currency', label: 'All currencies', options: [['PKR', 'PKR'], ['USD', 'USD']] },
        ]}
        dates={[{ name: 'from', label: 'From' }, { name: 'to', label: 'To' }]}
      />
      <div className="mt-6 overflow-x-auto">
        <table className="atable w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2">Order</th><th>Date</th><th>Customer</th><th>City</th><th>Items</th><th>Payment</th><th>Status</th><th className="text-right">Total</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b">
                <td className="atitle py-2"><Link className="underline" href={`/admin/orders/${o.id}`}>{o.orderNo}</Link></td>
                <td data-label="Date">{o.createdAt.toLocaleDateString('en-GB')}</td><td data-label="Customer">{o.name}</td><td data-label="City">{o.city}, {o.country}</td>
                <td data-label="Items">{o.items.reduce((s, i) => s + i.qty, 0)}</td><td data-label="Payment">{o.paymentMethod === 'STRIPE' ? (o.paymentStatus === 'PAID' ? 'Card: paid' : 'Card: not paid') : 'COD'}</td><td data-label="Status"><StatusBadge status={o.status} /></td><td data-label="Total" className="text-right">{money(o.total, o.currency)}</td>
                <td className="aactions">
                  <div className="flex justify-end gap-3">
                    <Link href={`/admin/orders/${o.id}#edit`} className="text-brand-accent underline">Edit</Link>
                    <form action={deleteOrder}><input type="hidden" name="id" value={o.id} /><ConfirmButton message={`Delete order ${o.orderNo} for good?${o.paymentStatus === 'PAID' ? ' It was paid by card: deleting it does not refund the money.' : ''}`}>Delete</ConfirmButton></form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!orders.length && <p className="py-10 text-center text-sm text-neutral-500">No orders match.</p>}
      <Pagination info={list} path="/admin/orders" params={sp} />
    </div>
  );
}
