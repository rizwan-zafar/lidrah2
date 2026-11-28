import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { money } from '@/lib/utils';

export default async function AdminOrders(props) {
  const searchParams = await props.searchParams;
  const status = searchParams?.status;
  const orders = await prisma.order.findMany({ where: status ? { status } : {}, orderBy: { id: 'desc' }, include: { items: true } });
  return (
    <div>
      <h1 className="text-3xl">Orders ({orders.length})</h1>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <Link href="/admin/orders" className={!status ? 'font-semibold underline' : ''}>All</Link>
        {['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className={status === s ? 'font-semibold underline' : ''}>{s}</Link>
        ))}
      </div>
      <table className="mt-6 w-full text-left text-sm">
        <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2">Order</th><th>Date</th><th>Customer</th><th>City</th><th>Items</th><th>Status</th><th className="text-right">Total</th></tr></thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b">
              <td className="py-2"><Link className="underline" href={`/admin/orders/${o.id}`}>{o.orderNo}</Link></td>
              <td>{o.createdAt.toLocaleDateString('en-GB')}</td><td>{o.name}</td><td>{o.city}, {o.country}</td>
              <td>{o.items.reduce((s, i) => s + i.qty, 0)}</td><td>{o.status}</td><td className="text-right">{money(o.total, o.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
