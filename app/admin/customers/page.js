import { prisma } from '@/lib/prisma';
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
    ],
  };
  const [found, total] = await Promise.all([prisma.user.count({ where }), prisma.user.count()]);
  const list = pageInfo(found, sp.page, 20);
  const users = await prisma.user.findMany({ where, orderBy: { id: 'desc' }, include: { _count: { select: { orders: true } } }, skip: list.skip, take: list.perPage });
  return (
    <div>
      <h1 className="text-3xl">Customers ({found === total ? total : `${found} of ${total}`})</h1>
      <AdminFilters
        action="/admin/customers"
        values={sp}
        search={{ name: 'q', placeholder: 'Search name, email or phone' }}
        selects={[{ name: 'role', label: 'All roles', options: [['USER', 'Customers'], ['ADMIN', 'Admins']] }]}
      />
      <table className="mt-6 w-full text-left text-sm">
        <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2">Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Orders</th><th>Joined</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} className="border-b">
              <td className="py-2">{u.name}</td><td>{u.email}</td><td>{u.phone || '—'}</td><td>{u.role}</td><td>{u._count.orders}</td><td>{u.createdAt.toLocaleDateString('en-GB')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!users.length && <p className="py-10 text-center text-sm text-neutral-500">No customers match.</p>}
      <Pagination info={list} path="/admin/customers" params={sp} />
    </div>
  );
}
