// An affiliate's public page: lidrah.com/their-username. The shop's own pages take priority over this.
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { marketplace, publicProfile, usernameProblem } from '@/lib/affiliate';
import { matches, readParams } from '@/lib/filters';
import { pageOf } from '@/lib/pagination';
import Pagination from '@/components/Pagination';

async function find(params) {
  const { username } = await params;
  const name = username.toLowerCase();
  if (usernameProblem(name)) notFound();
  const profile = await publicProfile(name);
  if (!profile) notFound();
  if (username !== name) permanentRedirect(`/${name}`);
  return profile;
}

export async function generateMetadata({ params }) {
  const profile = await find(params);
  return { title: profile.displayName, description: profile.bio || `Product picks by ${profile.displayName}.` };
}

export default async function AffiliatePage(props) {
  const profile = await find(props.params);
  const sp = readParams(await props.searchParams);
  const all = await prisma.affiliateProduct.findMany({ where: { affiliateId: profile.id, isVisible: true, removedByAdmin: false }, orderBy: { id: 'desc' } });
  const items = all.map((p) => ({ ...p, shop: marketplace(p.url) }));
  const shops = [...new Set(items.map((p) => p.shop))].sort();
  const categories = [...new Set(items.map((p) => p.category).filter(Boolean))].sort();
  const shown = items.filter((p) =>
    matches(sp.q, p.name, p.description, p.category, p.shop) && (!sp.shop || p.shop === sp.shop) && (!sp.category || p.category === sp.category));
  const list = pageOf(shown, sp.page, 24);
  const base = `/${profile.username}`;
  const filtered = sp.q || sp.shop || sp.category;
  const select = (name, label, options) => options.length > 1 && (
    <select name={name} aria-label={label} defaultValue={sp[name] || ''} className="input !w-auto max-w-full">
      <option value="">{label}</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );

  return (
    <>
      <section className="dark-bg">
        <div className="wrap relative py-12 text-center">
          <p className="eyebrow !text-brand-sand">@{profile.username}</p>
          <h1 className="mt-2 break-words text-4xl text-white md:text-5xl">{profile.displayName}</h1>
          {profile.bio && <p className="mx-auto mt-3 max-w-xl break-words text-sm leading-6 text-brand-sand">{profile.bio}</p>}
        </div>
      </section>

      <div className="wrap pb-16 pt-6">
        <p className="rounded-xl bg-brand-soft p-3 text-center text-xs leading-5 text-brand/70">
          These products are sold by other websites, not by Lidrah. {profile.displayName} may earn a commission when you buy through these links. Check the price and details on the seller’s site.
        </p>

        <form key={`${sp.q}|${sp.shop}|${sp.category}`} action={base} role="search" className="mt-5 flex flex-wrap gap-2">
          <input type="search" name="q" defaultValue={sp.q || ''} placeholder="Search these products…" aria-label="Search these products" className="input !w-full sm:!w-80" />
          {select('shop', 'All shops', shops)}
          {select('category', 'All categories', categories)}
          <button className="btn !py-2.5">Search</button>
          {filtered && <Link href={base} className="px-2 py-2.5 text-sm text-brand-accent underline">Clear</Link>}
        </form>
        <p className="mt-4 text-sm text-neutral-500">{shown.length} product{shown.length === 1 ? '' : 's'}</p>

        {shown.length === 0 && <p className="py-16 text-center text-sm text-neutral-500">{all.length ? 'No products match your search.' : 'No products have been added yet.'}</p>}
        <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5">
          {list.rows.map((p) => (
            <li key={p.id} className="min-w-0">
              {/* leaves Lidrah: opens the seller's page in a new tab, counted on the way */}
              <a href={`/go/${p.id}`} target="_blank" rel="sponsored nofollow noopener" className="group block">
                <span className="block aspect-square overflow-hidden rounded-2xl bg-brand-soft">
                  <img src={p.image || '/placeholder.svg'} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                </span>
                {p.category && <span className="ptype mt-3 block">{p.category}</span>}
                <span className="mt-1 block break-words text-sm font-semibold">{p.name}</span>
                {p.description && <span className="mt-1 line-clamp-2 break-words text-xs leading-5 text-brand/60">{p.description}</span>}
                {p.price && <span className="mt-1 block text-sm">{p.price}</span>}
                <span className="mt-2 inline-block break-all rounded-full border border-brand px-4 py-1.5 text-xs font-semibold group-hover:bg-brand group-hover:text-brand-ivory">View on {p.shop} ↗</span>
              </a>
            </li>
          ))}
        </ul>
        <Pagination info={list} path={base} params={sp} />
      </div>
    </>
  );
}
