import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { money } from '@/lib/utils';
import { mailEnabled } from '@/lib/mail';

export default async function Dashboard() {
  const [products, orders, customers, subs, revenue, recent] = await Promise.all([
    prisma.product.count(),
    prisma.order.count(),
    prisma.user.count({ where: { role: 'USER' } }),
    prisma.subscriber.count(),
    prisma.order.groupBy({ by: ['currency'], _sum: { total: true }, where: { status: { not: 'CANCELLED' }, NOT: { paymentMethod: 'STRIPE', paymentStatus: 'UNPAID' } } }),
    prisma.order.findMany({ orderBy: { id: 'desc' }, take: 8 }),
  ]);
  const cards = [['Products', products], ['Orders', orders], ['Customers', customers], ['Subscribers', subs], ...['PKR', 'USD'].map((c) => [`Revenue (${c})`, money(revenue.find((r) => r.currency === c)?._sum.total || 0, c)])];
  return (
    <div>
      <h1 className="text-3xl">Dashboard</h1>
      {!mailEnabled() && (
        <p role="alert" className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <b>Email is not set up.</b> New accounts are not asked for a verification code and no order emails are sent. Add the SMTP settings and restart the site.
        </p>
      )}
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        {cards.map(([l, v]) => (
          <div key={l} className="border p-4"><p className="text-xs uppercase tracking-widest text-neutral-500">{l}</p><p className="mt-1 text-2xl font-semibold">{v}</p></div>
        ))}
      </div>
      <h2 className="mb-3 mt-10 text-xl">Recent orders</h2>
      <div className="overflow-x-auto">
        <table className="atable w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2">Order</th><th>Customer</th><th>Status</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {recent.map((o) => (
              <tr key={o.id} className="border-b">
                <td className="atitle py-2"><Link className="underline" href={`/admin/orders/${o.id}`}>{o.orderNo}</Link></td>
                <td data-label="Customer">{o.name}</td><td data-label="Status">{o.status}</td><td data-label="Total" className="text-right">{money(o.total, o.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
