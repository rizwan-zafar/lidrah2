import { prisma } from '@/lib/prisma';

export default async function AdminCustomers() {
  const users = await prisma.user.findMany({ orderBy: { id: 'desc' }, include: { _count: { select: { orders: true } } } });
  return (
    <div>
      <h1 className="text-3xl">Customers ({users.length})</h1>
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
    </div>
  );
}
