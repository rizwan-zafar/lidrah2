import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import ConfirmButton from '@/components/ConfirmButton';
import { setCustomerBlocked } from '../manage';
import AdminFilters from '@/components/AdminFilters';
import { readParams, words } from '@/lib/filters';
import Pagination from '@/components/Pagination';
import { pageInfo } from '@/lib/pagination';

export default async function AdminCustomers(props) {
  const sp = readParams(await props.searchParams);
  const where = {
    AND: [
      ...words(sp.q).map((w) => ({ OR: ['name', 'email', 'phone'].map((field) => ({ [field]: { contains: w } })) })),
      ['USER', 'ADMIN'].includes(sp.role) ? { role: sp.role } : {},
      sp.status === 'blocked' ? { blockedAt: { not: null } } : sp.status === 'active' ? { blockedAt: null } : {},
    ],
  };
  const [found, total] = await Promise.all([prisma.user.count({ where }), prisma.user.count()]);
  const list = pageInfo(found, sp.page, 20);
  const users = await prisma.user.findMany({ where, orderBy: { id: 'desc' }, include: { _count: { select: { orders: true } } }, skip: list.skip, take: list.perPage });
  return (
    <div>
      <h1 className="text-3xl">Customers ({found === total ? total : `${found} of ${total}`})</h1>
      {sp.error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{sp.error}</p>}
      {['deleted', 'blocked', 'unblocked'].includes(sp.saved) && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">Customer {sp.saved}.</p>}
      <AdminFilters
        action="/admin/customers"
        values={sp}
        search={{ name: 'q', placeholder: 'Search name, email or phone' }}
        selects={[
          { name: 'role', label: 'All roles', options: [['USER', 'Customers'], ['ADMIN', 'Admins']] },
          { name: 'status', label: 'Any status', options: [['active', 'Not blocked'], ['blocked', 'Blocked']] },
        ]}
      />
      <table className="mt-6 w-full text-left text-sm">
        <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2">Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Orders</th><th>Joined</th><th>Status</th><th className="text-right">Actions</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b">
              <td className="py-2"><Link className="underline" href={`/admin/customers/${u.id}`}>{u.name}</Link></td><td>{u.email}</td><td>{u.phone || '—'}</td><td>{u.role}</td><td>{u._count.orders}</td><td>{u.createdAt.toLocaleDateString('en-GB')}</td>
              <td>{u.blockedAt ? <span className="font-semibold text-red-700">Blocked</span> : u.emailVerifiedAt || u.role === 'ADMIN' ? 'Active' : 'Not confirmed'}</td>
              <td>
                {u.role === 'USER' && (
                  <div className="flex justify-end gap-3">
                    <Link href={`/admin/customers/${u.id}`} className="text-brand-accent underline">Edit</Link>
                    <form action={setCustomerBlocked}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="block" value={u.blockedAt ? '0' : '1'} />
                      {u.blockedAt
                        ? <button className="underline">Unblock</button>
                        : <ConfirmButton className="underline" message={`Block ${u.name}? They will not be able to sign in or order.`}>Block</ConfirmButton>}
                    </form>
                    <Link href={`/admin/customers/${u.id}#delete`} className="text-red-600 underline">Delete</Link>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!users.length && <p className="py-10 text-center text-sm text-neutral-500">No customers match.</p>}
      <Pagination info={list} path="/admin/customers" params={sp} />
    </div>
  );
}
