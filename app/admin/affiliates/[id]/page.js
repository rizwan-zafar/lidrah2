import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { STATUS, marketplace } from '@/lib/affiliate';
import { setItemRemoved } from '../actions';

// One affiliate's listings, so unsuitable ones can be taken off.
export default async function AdminAffiliate(props) {
  const { id } = await props.params;
  const a = await prisma.affiliateProfile.findUnique({ where: { id: parseInt(id) || 0 }, include: { products: { orderBy: { id: 'desc' } } } });
  if (!a) notFound();
  return (
    <div className="max-w-3xl">
      <Link href="/admin/affiliates" className="text-sm text-brand-accent">← All affiliates</Link>
      <h1 className="mt-2 break-words text-3xl">{a.displayName}</h1>
      <p className="text-sm text-neutral-500">/{a.username} · {STATUS[a.status] || a.status}</p>
      {a.bio && <p className="mt-2 break-words text-sm">{a.bio}</p>}
      <ul className="mt-5 space-y-3">
        {a.products.map((p) => (
          <li key={p.id} className="admin-card flex flex-wrap items-start gap-4 text-sm">
            <img src={p.image || '/placeholder.svg'} alt="" referrerPolicy="no-referrer" className="h-16 w-16 flex-none rounded-lg bg-brand-soft object-cover" />
            <div className="min-w-0 flex-1">
              <p className="break-words font-semibold">{p.name}</p>
              {p.description && <p className="break-words text-neutral-600">{p.description}</p>}
              <p className="text-xs text-neutral-500">{marketplace(p.url)}{p.price && ` · ${p.price}`} · {p.clicks} clicks{!p.isVisible && ' · hidden by affiliate'}</p>
              {/* shown as text so it can be read before it is opened */}
              <p className="break-all text-xs text-neutral-500">{p.url}</p>
            </div>
            <form action={setItemRemoved}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="removed" value={p.removedByAdmin ? '0' : '1'} />
              <button className={p.removedByAdmin ? 'underline' : 'text-red-600 underline'}>{p.removedByAdmin ? 'Restore' : 'Remove from page'}</button>
            </form>
          </li>
        ))}
      </ul>
      {!a.products.length && <p className="mt-5 text-sm text-neutral-500">No products yet.</p>}
    </div>
  );
}
