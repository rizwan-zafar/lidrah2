import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { money } from '@/lib/utils';
import { mailEnabled } from '@/lib/mail';
import StatusBadge, { statusName } from '@/components/StatusBadge';

const LOW_STOCK = 5; // the same limit as the "Low stock" filter on Products
const STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
// money that counts: not cancelled, and not a card order still waiting for payment
const EARNED = { status: { not: 'CANCELLED' }, NOT: { paymentMethod: 'STRIPE', paymentStatus: 'UNPAID' } };
const CARD_UNPAID = { paymentMethod: 'STRIPE', paymentStatus: 'UNPAID', status: { not: 'CANCELLED' } };

function Stat({ label, value, note, href }) {
  return (
    <Link href={href} className="admin-card block transition hover:border-brand-sand hover:shadow-md">
      <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500">{label}</p>
      <p className="mt-2 break-words text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-neutral-500">{note}</p>
    </Link>
  );
}

export default async function Dashboard() {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sum = (where) => prisma.order.groupBy({ by: ['currency'], _sum: { total: true }, where });
  const [revenue, month, byStatus, monthOrders, unpaid, customers, subscribers, products, recent] = await Promise.all([
    sum(EARNED),
    sum({ ...EARNED, createdAt: { gte: since } }),
    prisma.order.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.order.count({ where: { createdAt: { gte: since } } }),
    prisma.order.count({ where: CARD_UNPAID }),
    prisma.user.count({ where: { role: 'USER' } }),
    prisma.subscriber.count(),
    prisma.product.findMany({ select: { id: true, name: true, color: true, isActive: true, isWorldwide: true, priceUsdCents: true, variants: { select: { stock: true } } } }),
    prisma.order.findMany({ orderBy: { id: 'desc' }, take: 6 }),
  ]);

  const total = (rows, currency) => money(rows.find((r) => r.currency === currency)?._sum.total || 0, currency);
  const count = (status) => byStatus.find((r) => r.status === status)?._count._all || 0;
  const orders = byStatus.reduce((s, r) => s + r._count._all, 0);
  // unpaid card orders are pending too, but there is nothing to do with them yet
  const toConfirm = await prisma.order.count({ where: { status: 'PENDING', NOT: { paymentMethod: 'STRIPE', paymentStatus: 'UNPAID' } } });

  const active = products.filter((p) => p.isActive).map((p) => ({ ...p, stock: p.variants.reduce((s, v) => s + v.stock, 0) }));
  const out = active.filter((p) => p.stock === 0);
  const low = active.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK);
  const unpriced = products.filter((p) => p.isWorldwide && !p.priceUsdCents).length;

  const newAffiliates = await prisma.affiliateProfile.count({ where: { status: 'PENDING' } }).catch(() => 0);

  // [how many, what it is, where to deal with it, urgent]
  const todo = [
    [toConfirm, 'new orders to confirm', '/admin/orders?status=PENDING', true],
    [count('CONFIRMED'), 'confirmed orders to ship', '/admin/orders?status=CONFIRMED', true],
    [out.length, 'products out of stock', '/admin/products?stock=out&status=active'],
    [newAffiliates, 'affiliate pages to approve', '/admin/affiliates?status=PENDING', true],
    [low.length, 'products low on stock', '/admin/products?stock=low&status=active'],
    [unpaid, 'card orders waiting for payment', '/admin/orders?payment=unpaid'],
    [unpriced, 'worldwide products without a US$ price', '/admin/products?market=unpriced'],
  ].filter(([n]) => n > 0);
  const restock = [...out, ...low].slice(0, 6);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Dashboard</h1>
          <p className="text-sm text-neutral-500">How your shop is doing, and what needs you today.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/products/new" className="btn !py-2.5">+ Add product</Link>
          <Link href="/admin/orders" className="btn-outline !py-2.5">View orders</Link>
        </div>
      </div>

      {!mailEnabled() && (
        <p role="alert" className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <b>Email is not set up.</b> New accounts are not asked for a verification code and no order emails are sent. Add the SMTP settings and restart the site.
        </p>
      )}

      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Sales (PKR)" value={total(revenue, 'PKR')} note={`${total(month, 'PKR')} in the last 30 days`} href="/admin/orders?currency=PKR" />
        <Stat label="Sales (US$)" value={total(revenue, 'USD')} note={`${total(month, 'USD')} in the last 30 days`} href="/admin/orders?currency=USD" />
        <Stat label="Orders" value={orders} note={`${monthOrders} in the last 30 days`} href="/admin/orders" />
        <Stat label="Customers" value={customers} note={`${subscribers} newsletter subscribers`} href="/admin/customers" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* on narrow screens the to-do list comes first */}
        <div className="order-2 min-w-0 space-y-5 xl:order-1">
          <section className="admin-card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xl">Recent orders</h2>
              <Link href="/admin/orders" className="text-sm text-brand-accent underline">See all</Link>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <li key={s}><Link href={`/admin/orders?status=${s}`} className="inline-block rounded-full border border-neutral-200 px-3 py-1 text-xs hover:border-brand-accent">{statusName(s)} <b>{count(s)}</b></Link></li>
              ))}
            </ul>
            {recent.length === 0 ? (
              <p className="py-8 text-center text-sm text-neutral-500">No orders yet. New orders appear here.</p>
            ) : (
              <ul className="mt-3 divide-y divide-neutral-100">
                {recent.map((o) => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${o.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3 text-sm hover:bg-brand-soft/50 sm:grid-cols-[minmax(0,1fr)_110px_120px]">
                      <span className="min-w-0">
                        <b className="block truncate">{o.name}</b>
                        <span className="block text-xs text-neutral-500">{o.orderNo} · {o.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                      </span>
                      <span className="justify-self-end sm:justify-self-start"><StatusBadge status={o.status} /></span>
                      <span className="col-span-2 font-semibold tabular-nums sm:col-span-1 sm:text-right">{money(o.total, o.currency)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="order-1 min-w-0 space-y-5 xl:order-2">
          <section className="admin-card">
            <h2 className="text-xl">Needs your attention</h2>
            {todo.length === 0 ? (
              <p className="mt-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">All caught up. Nothing is waiting for you.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {todo.map(([n, text, href, urgent]) => (
                  <li key={text}>
                    <Link href={href} className="flex items-center gap-3 rounded-xl border border-neutral-200 p-3 text-sm transition hover:border-brand-accent">
                      <span className={`grid h-8 min-w-8 place-items-center rounded-full px-2 text-sm font-semibold ${urgent ? 'bg-brand text-brand-ivory' : 'bg-brand-soft'}`}>{n}</span>
                      <span className="min-w-0 flex-1">{text}</span>
                      <span aria-hidden="true" className="text-neutral-400">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {restock.length > 0 && (
            <section className="admin-card">
              <h2 className="text-xl">Restock soon</h2>
              <ul className="mt-2 divide-y divide-neutral-100 text-sm">
                {restock.map((p) => (
                  <li key={p.id}>
                    <Link href={`/admin/products/${p.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-brand-accent">
                      <span className="min-w-0 truncate">{p.name}{p.color && <span className="text-neutral-500"> · {p.color}</span>}</span>
                      <span className={`flex-none text-xs font-semibold ${p.stock === 0 ? 'text-red-700' : 'text-amber-800'}`}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
