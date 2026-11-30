import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { money } from '@/lib/utils';
import ConfirmButton from '@/components/ConfirmButton';
import Pagination from '@/components/Pagination';
import { readParams } from '@/lib/filters';
import { pageInfo } from '@/lib/pagination';
import { deleteCustomer, deleteOrder, setCustomerBlocked, updateCustomer } from '../../manage';

const SAVED = {
  details: 'Customer saved.',
  email: 'Customer saved. The new email address has to be confirmed.',
  blocked: 'Customer blocked. They are signed out and cannot sign in or order.',
  unblocked: 'Customer unblocked.',
  'order-deleted': 'Order deleted.',
};

export default async function AdminCustomer(props) {
  const { id } = await props.params;
  const sp = readParams(await props.searchParams);
  const u = await prisma.user.findUnique({ where: { id: parseInt(id) || 0 } });
  if (!u) notFound();
  const where = { userId: u.id };
  const list = pageInfo(await prisma.order.count({ where }), sp.page, 10);
  const orders = await prisma.order.findMany({ where, orderBy: { id: 'desc' }, skip: list.skip, take: list.perPage });
  const customer = u.role === 'USER';

  return (
    <div className="max-w-3xl">
      <Link href="/admin/customers" className="text-sm text-brand-accent">← All customers</Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">{u.name}</h1>
        {customer && (
          <form action={setCustomerBlocked}>
            <input type="hidden" name="id" value={u.id} />
            <input type="hidden" name="block" value={u.blockedAt ? '0' : '1'} />
            {u.blockedAt
              ? <button className="btn !py-2">Unblock customer</button>
              : <ConfirmButton className="btn-outline !py-2" message={`Block ${u.name}? They will not be able to sign in or order.`}>Block customer</ConfirmButton>}
          </form>
        )}
      </div>
      <p className="mt-1 text-sm text-neutral-500">
        Joined {u.createdAt.toLocaleDateString('en-GB')} · {u.emailVerifiedAt ? 'Email confirmed' : 'Email not confirmed'}
        {u.blockedAt && <span className="font-semibold text-red-700"> · Blocked on {u.blockedAt.toLocaleDateString('en-GB')}</span>}
      </p>
      {sp.error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{sp.error}</p>}
      {SAVED[sp.saved] && !sp.error && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{SAVED[sp.saved]}</p>}

      {customer ? (
        <form key={[u.name, u.email, u.phone, u.address, u.address2, u.city, u.state, u.postalCode, u.country].join('|')} action={updateCustomer} className="mt-6 grid gap-4 border p-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={u.id} />
          <div><label className="label" htmlFor="name">Name</label><input id="name" required maxLength={100} name="name" defaultValue={u.name} className="input" /></div>
          <div><label className="label" htmlFor="email">Email</label><input id="email" required type="email" maxLength={190} name="email" defaultValue={u.email} className="input" /></div>
          <div><label className="label" htmlFor="phone">Phone</label><input id="phone" maxLength={30} name="phone" defaultValue={u.phone || ''} className="input" /></div>
          <div><label className="label" htmlFor="city">City</label><input id="city" maxLength={100} name="city" defaultValue={u.city || ''} className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="address">Address</label><input id="address" maxLength={500} name="address" defaultValue={u.address || ''} className="input" /></div>
          <div><label className="label" htmlFor="address2">Apartment, suite, unit</label><input id="address2" maxLength={120} name="address2" defaultValue={u.address2 || ''} className="input" /></div>
          <div><label className="label" htmlFor="state">State / Province</label><input id="state" maxLength={60} name="state" defaultValue={u.state || ''} className="input" /></div>
          <div><label className="label" htmlFor="postalCode">ZIP / Postal code</label><input id="postalCode" maxLength={20} name="postalCode" defaultValue={u.postalCode || ''} className="input" /></div>
          <div><label className="label" htmlFor="country">Country</label><input id="country" maxLength={60} name="country" defaultValue={u.country || ''} className="input" /></div>
          <div className="sm:col-span-2"><button className="btn">Save customer</button></div>
        </form>
      ) : (
        <p className="mt-6 border p-4 text-sm">{u.email}<br />This is an admin account, so it cannot be edited, blocked or deleted here.</p>
      )}

      <h2 className="mb-3 mt-10 text-xl">Orders ({list.total})</h2>
      {orders.length === 0 ? <p className="text-sm text-neutral-500">No orders.</p> : (
        <div className="overflow-x-auto"><table className="atable w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2">Order</th><th>Date</th><th>Status</th><th className="text-right">Total</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b">
                <td className="atitle py-2"><Link className="underline" href={`/admin/orders/${o.id}`}>{o.orderNo}</Link></td>
                <td data-label="Date">{o.createdAt.toLocaleDateString('en-GB')}</td><td data-label="Status">{o.status}</td><td data-label="Total" className="text-right">{money(o.total, o.currency)}</td>
                <td className="aactions">
                  <div className="flex justify-end gap-3">
                    <Link href={`/admin/orders/${o.id}#edit`} className="text-brand-accent underline">Edit</Link>
                    <form action={deleteOrder}><input type="hidden" name="id" value={o.id} /><ConfirmButton message={`Delete order ${o.orderNo} for good?`}>Delete</ConfirmButton></form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <Pagination info={list} path={`/admin/customers/${u.id}`} params={sp} scroll={false} />

      {customer && (
        <form id="delete" action={deleteCustomer} className="mt-10 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm">
          <input type="hidden" name="id" value={u.id} />
          <h2 className="text-xl">Delete customer</h2>
          <p className="mt-1">This removes the account for good. To stop someone ordering without losing records, block them instead.</p>
          <label className="mt-3 flex items-start gap-2">
            <input type="checkbox" name="deleteOrders" className="mt-1" />
            <span>Also delete their orders ({list.total}). Otherwise the orders are kept without an account.</span>
          </label>
          <ConfirmButton className="btn mt-4 !bg-red-700 !py-2" message={`Delete ${u.name} for good? This cannot be undone.`}>Delete customer</ConfirmButton>
        </form>
      )}
    </div>
  );
}
