import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/auth';
import { money } from '@/lib/utils';
import LogoutButton from '@/components/LogoutButton';
import Pagination from '@/components/Pagination';
import { readParams } from '@/lib/filters';
import { pageInfo } from '@/lib/pagination';
import ProfileCard from './ProfileCard';
import VerifyNotice from '@/components/VerifyNotice';
import { needsVerification } from '@/lib/verify';

export const metadata = { title: 'My account' };

export default async function Account(props) {
  const user = await requireUser();
  const sp = readParams(await props.searchParams);
  const where = { userId: user.id };
  const list = pageInfo(await prisma.order.count({ where }), sp.page, 10);
  const orders = await prisma.order.findMany({ where, include: { items: true }, orderBy: { id: 'desc' }, skip: list.skip, take: list.perPage });
  return (
    <div className="container-x max-w-3xl py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl">Hello, {user.name.split(' ')[0]}</h1>
          <p className="text-sm text-neutral-500">{user.email}</p>
        </div>
        <div className="flex gap-2">
          {user.role === 'ADMIN' && <Link href="/admin" className="btn">Admin</Link>}
          <Link href="/affiliate/dashboard" className="btn-outline">Affiliate page</Link>
          <LogoutButton />
        </div>
      </div>
      {needsVerification(user) && <div className="mt-8"><VerifyNotice email={user.email} /></div>}
      <ProfileCard user={user} error={sp.error} saved={sp.saved} />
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
      <Pagination info={list} path="/account" params={sp} />
    </div>
  );
}
