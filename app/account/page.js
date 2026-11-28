import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { money } from '@/lib/utils';
import LogoutButton from '@/components/LogoutButton';

export const metadata = { title: 'My account' };

export default async function Account() {
  const user = await requireUser();
  const orders = await prisma.order.findMany({ where: { userId: user.id }, include: { items: true }, orderBy: { id: 'desc' } });
  return (
    <div className="container-x max-w-3xl py-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl">Hello, {user.name.split(' ')[0]}</h1>
          <p className="text-sm text-neutral-500">{user.email}</p>
        </div>
        <div className="flex gap-2">
          {user.role === 'ADMIN' && <Link href="/admin" className="btn">Admin</Link>}
          <LogoutButton />
        </div>
      </div>
      <h2 className="mb-4 mt-10 text-2xl">Order history</h2>
      {orders.length === 0 ? (
        <p className="text-neutral-500">No orders yet.</p>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/order/${o.orderNo}`} className="flex justify-between border p-4 text-sm hover:bg-brand-soft">
              <span>{o.orderNo} · {o.items.length} item(s) · {o.createdAt.toLocaleDateString('en-GB')}</span>
              <span>{o.status} · {money(o.total, o.currency)}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
