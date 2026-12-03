import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { AUTO_APPROVE_KEY, STATUS } from '@/lib/affiliate';
import { readParams, words } from '@/lib/filters';
import { pageInfo } from '@/lib/pagination';
import AdminFilters from '@/components/AdminFilters';
import Pagination from '@/components/Pagination';
import ConfirmButton from '@/components/ConfirmButton';
import { deleteAffiliate, saveApproval, setAffiliateStatus } from './actions';

const SAVED = { approved: 'Affiliate approved. Their page is live.', suspended: 'Affiliate suspended. Their page is hidden.', deleted: 'Affiliate page deleted.', setting: 'Setting saved.' };

export default async function AdminAffiliates(props) {
  const sp = readParams(await props.searchParams);
  const where = {
    AND: [
      ...words(sp.q).map((w) => ({ OR: [{ username: { contains: w } }, { displayName: { contains: w } }, { user: { is: { email: { contains: w } } } }] })),
      STATUS[sp.status] ? { status: sp.status } : {},
    ],
  };
  let list, rows, auto;
  try {
    list = pageInfo(await prisma.affiliateProfile.count({ where }), sp.page, 20);
    rows = await prisma.affiliateProfile.findMany({ where, orderBy: { id: 'desc' }, skip: list.skip, take: list.perPage, include: { user: { select: { email: true } }, _count: { select: { products: true } } } });
    auto = (await prisma.setting.findUnique({ where: { key: AUTO_APPROVE_KEY } }))?.value === '1';
  } catch (error) {
    console.error(`Affiliates: ${error.message.split('\n').pop()}`);
    return (
      <div>
        <h1 className="text-3xl">Affiliates</h1>
        <p role="alert" className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm"><b>One database step is missing.</b> Run <code>prisma/migrations/10_affiliates/migration.sql</code>, then reload.</p>
      </div>
    );
  }

  const button = (id, status, label, cls) => (
    <form action={setAffiliateStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button className={cls}>{label}</button>
    </form>
  );

  return (
    <div>
      <h1 className="text-3xl">Affiliates ({list.total})</h1>
      <p className="text-sm text-neutral-500">People who list products from other shops on their own page.</p>
      {SAVED[sp.saved] && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{SAVED[sp.saved]}</p>}

      <form key={String(auto)} action={saveApproval} className="admin-card mt-4 flex flex-wrap items-center gap-3 text-sm">
        <label className="flex min-w-0 flex-1 items-start gap-2">
          <input type="checkbox" name="auto" defaultChecked={auto} className="mt-1" />
          <span><b>Publish new affiliate pages without approval.</b> <span className="text-neutral-500">Leave unticked to check each one first, which protects the shop from spam and scam links.</span></span>
        </label>
        <button className="btn-outline !px-4 !py-2">Save</button>
      </form>

      <AdminFilters action="/admin/affiliates" values={sp} search={{ name: 'q', placeholder: 'Search username, name or email' }} selects={[{ name: 'status', label: 'Any status', options: Object.entries(STATUS) }]} />

      <ul className="mt-4 space-y-3">
        {rows.map((a) => (
          <li key={a.id} className="admin-card flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <div className="min-w-0 flex-1">
              <p className="break-words font-semibold">{a.displayName} <span className="font-normal text-neutral-500">/{a.username}</span></p>
              <p className="break-all text-xs text-neutral-500">{a.user.email} · joined {a.createdAt.toLocaleDateString('en-GB')}</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${a.status === 'APPROVED' ? 'bg-green-100 text-green-900' : a.status === 'PENDING' ? 'bg-amber-100 text-amber-900' : 'bg-red-100 text-red-800'}`}>{STATUS[a.status] || a.status}</span>
            <Link href={`/admin/affiliates/${a.id}`} className="text-brand-accent underline">{a._count.products} product{a._count.products === 1 ? '' : 's'}</Link>
            {a.status !== 'APPROVED' && button(a.id, 'APPROVED', 'Approve', 'btn !px-4 !py-1.5')}
            {a.status === 'APPROVED' && button(a.id, 'SUSPENDED', 'Suspend', 'underline')}
            <form action={deleteAffiliate}>
              <input type="hidden" name="id" value={a.id} />
              <ConfirmButton message={`Delete the affiliate page “${a.username}” and its products? Their shop account is kept.`}>Delete</ConfirmButton>
            </form>
          </li>
        ))}
      </ul>
      {!rows.length && <p className="py-10 text-center text-sm text-neutral-500">No affiliates found.</p>}
      <Pagination info={list} path="/admin/affiliates" params={sp} />
    </div>
  );
}
