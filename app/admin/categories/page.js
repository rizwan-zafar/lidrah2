import { prisma } from '@/lib/prisma';
import { saveCategory, deleteCategory, saveCollection, deleteCollection } from '../actions';
import { MarketChecks } from '@/components/MarketFields';
import AdminFilters from '@/components/AdminFilters';
import Link from 'next/link';
import { matches, readParams } from '@/lib/filters';
import Pagination from '@/components/Pagination';
import { pageOf } from '@/lib/pagination';
import HomeTiles from './HomeTiles';
import TileImage from './TileImage';
import ConfirmButton from '@/components/ConfirmButton';
import { readTileRefs } from '@/lib/home-tiles';
import { marketLabel } from '@/lib/availability';

export default async function AdminCategories(props) {
  const sp = readParams(await props.searchParams);
  const [cats, cols] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { _count: { select: { products: true } } } }),
    prisma.collection.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: true } } } }),
  ]);
  const shownCats = cats.filter((c) =>
    matches(sp.q, c.name, c.slug) && (sp.market !== 'pk' || c.inPakistan) && (sp.market !== 'world' || c.isWorldwide));
  const shownCols = cols.filter((c) => matches(sp.cq, c.name, c.slug, c.description));
  const tiles = await readTileRefs();
  const tileOptions = [
    ...cats.map((c) => ({ ref: `category:${c.id}`, name: c.name, kind: 'category', note: c.inPakistan && c.isWorldwide ? '' : ` · ${marketLabel(c)} only` })),
    ...cols.map((c) => ({ ref: `collection:${c.id}`, name: c.name, kind: 'collection', note: '' })),
  ];
  const catList = pageOf(shownCats, sp.page, 15);
  const colList = pageOf(shownCols, sp.cpage, 15);
  return (
    <div className="space-y-12">
      <section className="admin-card max-w-3xl">
        <h2 className="text-2xl">Home page: Shop by category</h2>
        <p className="mt-1 text-sm leading-6 text-neutral-500">
          Choose which tiles customers see on the home page, and their order. Each tile shows that category’s or collection’s picture, or its newest product photo if there is none. Upload pictures in the lists below.
        </p>
        {!tiles.ready && <p role="alert" className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm"><b>One database step is missing.</b> Run <code>prisma/migrations/7_site_settings/migration.sql</code>, then reload.</p>}
        {sp.tiles === 'saved' && <p role="status" className="mt-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">Saved. The home page is updated.</p>}
        <HomeTiles key={tiles.refs.join()} options={tileOptions} start={tiles.refs} ready={tiles.ready} />
      </section>

      <div>
        <h1 className="text-3xl">Categories ({shownCats.length === cats.length ? cats.length : `${shownCats.length} of ${cats.length}`})</h1>
        <p className="mt-1 text-sm text-neutral-500">Pictures are upright, 900 × 1200 px. After choosing one you can move and zoom it, then press Save.</p>
        {sp.error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{sp.error}</p>}

        <details className="admin-card mt-4">
          <summary className="cursor-pointer font-semibold">+ Add category</summary>
          <form action={saveCategory} className="mt-4 flex flex-wrap gap-5 border-t pt-4">
            <TileImage name="the new category" />
            <div className="grid min-w-[220px] flex-1 content-start gap-3 sm:grid-cols-2">
              <label><span className="label">Name</span><input required name="name" placeholder="e.g. Sandals" className="input" /></label>
              <label><span className="label">Order (smaller comes first)</span><input name="sortOrder" type="number" placeholder="0" className="input" /></label>
              <div className="sm:col-span-2"><span className="label">Sold in</span><MarketChecks /></div>
              <details className="sm:col-span-2"><summary className="cursor-pointer text-xs text-neutral-500">Use a picture link instead</summary><input name="image" aria-label="Picture link" placeholder="https://… or /photos/…" className="input mt-2" /></details>
              <div className="sm:col-span-2"><button className="btn !py-2.5">Add category</button></div>
            </div>
          </form>
        </details>

        <AdminFilters
          action="/admin/categories"
          values={sp}
          keep={{ cq: sp.cq, cpage: sp.cpage }}
          search={{ name: 'q', placeholder: 'Search categories' }}
          selects={[{ name: 'market', label: 'Any market', options: [['pk', 'Pakistan'], ['world', 'Worldwide']] }]}
        />

        <ul className="mt-4 grid gap-3 2xl:grid-cols-2">
          {catList.rows.map((c) => (
            <li key={c.id} className="admin-card">
              <form id={`cat-${c.id}`} key={`${c.name}-${c.inPakistan}-${c.isWorldwide}-${c.image}-${c.sortOrder}`} action={saveCategory} className="flex flex-wrap gap-5">
                <input type="hidden" name="id" value={c.id} />
                <TileImage current={c.image} name={c.name} />
                <div className="grid min-w-[200px] flex-1 content-start gap-3 sm:grid-cols-[1fr_110px]">
                  <label><span className="label">Name</span><input required name="name" defaultValue={c.name} className="input" /></label>
                  <label><span className="label">Order</span><input name="sortOrder" type="number" defaultValue={c.sortOrder} className="input" /></label>
                  <div className="sm:col-span-2"><span className="label">Sold in</span><MarketChecks row={c} /></div>
                  <details className="sm:col-span-2"><summary className="cursor-pointer text-xs text-neutral-500">Picture link</summary><input name="image" aria-label="Picture link" defaultValue={c.image || ''} className="input mt-2" /></details>
                </div>
              </form>
              <div className="mt-4 flex flex-wrap items-center gap-4 border-t pt-3 text-sm">
                <Link href={`/admin/products?category=${c.id}`} className="text-brand-accent underline">{c._count.products} product{c._count.products === 1 ? '' : 's'}</Link>
                <form action={deleteCategory} className="ml-auto">
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmButton message={`Delete the category “${c.name}”? Its ${c._count.products} product(s) are kept, without a category.`}>Delete</ConfirmButton>
                </form>
                <button form={`cat-${c.id}`} className="btn !px-6 !py-2">Save</button>
              </div>
            </li>
          ))}
        </ul>
        {!shownCats.length && <p className="py-6 text-center text-sm text-neutral-500">No categories match.</p>}
        <Pagination info={catList} path="/admin/categories" params={sp} scroll={false} />
      </div>

      <div>
        <h2 className="text-3xl">Collections ({shownCols.length === cols.length ? cols.length : `${shownCols.length} of ${cols.length}`})</h2>

        <details className="admin-card mt-4">
          <summary className="cursor-pointer font-semibold">+ Add collection</summary>
          <form action={saveCollection} className="mt-4 flex flex-wrap gap-5 border-t pt-4">
            <TileImage name="the new collection" />
            <div className="grid min-w-[220px] flex-1 content-start gap-3">
              <label><span className="label">Name</span><input required name="name" placeholder="e.g. Summer Edit" className="input" /></label>
              <label><span className="label">Description</span><input name="description" className="input" /></label>
              <details><summary className="cursor-pointer text-xs text-neutral-500">Use a picture link instead</summary><input name="image" aria-label="Picture link" placeholder="https://… or /photos/…" className="input mt-2" /></details>
              <div><button className="btn !py-2.5">Add collection</button></div>
            </div>
          </form>
        </details>

        <AdminFilters
          action="/admin/categories"
          values={sp}
          keep={{ q: sp.q, market: sp.market, page: sp.page }}
          search={{ name: 'cq', placeholder: 'Search collections' }}
        />

        <ul className="mt-4 grid gap-3 2xl:grid-cols-2">
          {colList.rows.map((c) => (
            <li key={c.id} className="admin-card">
              <form id={`col-${c.id}`} key={`${c.name}-${c.description}-${c.image}`} action={saveCollection} className="flex flex-wrap gap-5">
                <input type="hidden" name="id" value={c.id} />
                <TileImage current={c.image} name={c.name} />
                <div className="grid min-w-[200px] flex-1 content-start gap-3">
                  <label><span className="label">Name</span><input required name="name" defaultValue={c.name} className="input" /></label>
                  <label><span className="label">Description</span><input name="description" defaultValue={c.description || ''} className="input" /></label>
                  <details><summary className="cursor-pointer text-xs text-neutral-500">Picture link</summary><input name="image" aria-label="Picture link" defaultValue={c.image || ''} className="input mt-2" /></details>
                </div>
              </form>
              <div className="mt-4 flex flex-wrap items-center gap-4 border-t pt-3 text-sm">
                <Link href={`/admin/products?collection=${c.id}`} className="text-brand-accent underline">{c._count.products} product{c._count.products === 1 ? '' : 's'}</Link>
                <form action={deleteCollection} className="ml-auto">
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmButton message={`Delete the collection “${c.name}”? Its products are kept.`}>Delete</ConfirmButton>
                </form>
                <button form={`col-${c.id}`} className="btn !px-6 !py-2">Save</button>
              </div>
            </li>
          ))}
        </ul>
        {!shownCols.length && <p className="py-6 text-center text-sm text-neutral-500">No collections match.</p>}
        <Pagination info={colList} path="/admin/categories" params={sp} name="cpage" scroll={false} />
      </div>
    </div>
  );
}
