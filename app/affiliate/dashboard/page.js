import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getUser } from '@/lib/auth';
import { needsVerification } from '@/lib/verify';
import { siteUrl } from '@/lib/site';
import { MAX_PRODUCTS, STATUS, marketplace } from '@/lib/affiliate';
import { readParams } from '@/lib/filters';
import { pageOf } from '@/lib/pagination';
import Pagination from '@/components/Pagination';
import ConfirmButton from '@/components/ConfirmButton';
import { deleteItem } from '../actions';
import { ItemForm, JoinForm, PageForm } from '../Forms';
import CopyLink from './CopyLink';

export const metadata = { title: 'Affiliate dashboard', robots: { index: false } };

const SAVED = { created: 'Your affiliate page has been created.', page: 'Page saved.', added: 'Product added.', updated: 'Product saved.', deleted: 'Product deleted.' };
const card = 'rounded-2xl border border-neutral-200 bg-white p-5';

export default async function Dashboard(props) {
  const user = await getUser();
  if (!user) redirect('/account/login?next=/affiliate/dashboard');
  if (needsVerification(user)) redirect('/account/verify?next=/affiliate/dashboard');
  const sp = readParams(await props.searchParams);
  const site = siteUrl().replace(/^https?:\/\//, '') || 'lidrah.com';

  let profile;
  try {
    profile = await prisma.affiliateProfile.findUnique({ where: { userId: user.id }, include: { products: { orderBy: { id: 'desc' } } } });
  } catch (error) {
    console.error(`Affiliate dashboard: ${error.message.split('\n').pop()}`);
    return <div className="container-x max-w-xl py-16"><h1 className="text-4xl">Affiliates</h1><p className="mt-4 text-sm">Affiliate pages are not available yet. Please try again later.</p></div>;
  }

  if (!profile)
    return (
      <div className="container-x max-w-xl py-12">
        <h1 className="text-4xl">Create your affiliate page</h1>
        <JoinForm site={site} />
      </div>
    );

  const path = `/${profile.username}`;
  const live = profile.status === 'APPROVED';
  const list = pageOf(profile.products, sp.page, 10);
  const clicks = profile.products.reduce((sum, p) => sum + p.clicks, 0);

  return (
    <div className="container-x max-w-3xl py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">Affiliate dashboard</p>
          <h1 className="mt-1 break-words text-4xl">{profile.displayName}</h1>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${live ? 'bg-green-100 text-green-900' : profile.status === 'PENDING' ? 'bg-amber-100 text-amber-900' : 'bg-red-100 text-red-800'}`}>{STATUS[profile.status] || profile.status}</span>
      </div>
      {SAVED[sp.saved] && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{SAVED[sp.saved]}</p>}
      {profile.status === 'PENDING' && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm">We check each new page before it goes live. You can add your products now.</p>}
      {profile.status === 'SUSPENDED' && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">Your page is hidden. Please contact hello@lidrah.com.</p>}

      <div className={`${card} mt-5 flex flex-wrap items-center gap-3`}>
        <p className="min-w-0 flex-1 break-all text-sm">Your link: <b>{site}{path}</b></p>
        <CopyLink path={path} />
        {live && <Link href={path} className="btn !py-2">View page</Link>}
      </div>
      <p className="mt-3 text-sm text-neutral-500">{profile.products.length} of {MAX_PRODUCTS} products · {clicks} click{clicks === 1 ? '' : 's'} to other shops</p>

      <details className={`${card} mt-5`} open={profile.products.length === 0}>
        <summary className="cursor-pointer font-semibold">+ Add product</summary>
        <div className="mt-4 border-t pt-4"><ItemForm key={`new-${profile.products.length}`} /></div>
      </details>

      <h2 className="mb-3 mt-8 text-2xl">My products</h2>
      {profile.products.length === 0 && <p className="text-sm text-neutral-500">No products yet.</p>}
      <ul className="space-y-3">
        {list.rows.map((p) => (
          <li key={p.id} className={card}>
            <div className="flex items-start gap-4">
              <img src={p.image || '/placeholder.svg'} alt="" referrerPolicy="no-referrer" className="h-16 w-16 flex-none rounded-lg bg-brand-soft object-cover" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="break-words font-semibold">{p.name}</p>
                <p className="text-xs text-neutral-500">{marketplace(p.url)}{p.price && ` · ${p.price}`} · {p.clicks} click{p.clicks === 1 ? '' : 's'}</p>
                {p.removedByAdmin ? <p className="text-xs font-semibold text-red-700">Removed from your page by Lidrah</p> : !p.isVisible && <p className="text-xs font-semibold text-amber-800">Hidden</p>}
              </div>
              <form action={deleteItem}>
                <input type="hidden" name="id" value={p.id} />
                <ConfirmButton message={`Delete “${p.name}” from your page?`} className="text-sm text-red-600 underline">Delete</ConfirmButton>
              </form>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-brand-accent">Edit</summary>
              <div className="mt-4 border-t pt-4"><ItemForm key={`${p.id}-${p.name}-${p.url}-${p.image}-${p.price}-${p.isVisible}`} item={p} /></div>
            </details>
          </li>
        ))}
      </ul>
      <Pagination info={list} path="/affiliate/dashboard" params={sp} />

      <details className={`${card} mt-8`}>
        <summary className="cursor-pointer font-semibold">Page settings</summary>
        <PageForm key={`${profile.displayName}-${profile.bio}`} profile={{ displayName: profile.displayName, bio: profile.bio }} />
      </details>
    </div>
  );
}
