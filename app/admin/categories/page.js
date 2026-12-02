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
          Choose which tiles customers see on the home page, and their order. Each tile shows that category’s or collection’s picture, or its newest product photo if there is none. Upload pictures in the lists below: they are fitted to the tile’s 900 × 1200 px shape for you. An upright picture of that size, with the product in the middle, looks best.
        </p>
        {!tiles.ready && <p role="alert" className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm"><b>One database step is missing.</b> Run <code>prisma/migrations/7_site_settings/migration.sql</code>, then reload.</p>}
        {sp.tiles === 'saved' && <p role="status" className="mt-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">Saved. The home page is updated.</p>}
        <HomeTiles key={tiles.refs.join()} options={tileOptions} start={tiles.refs} ready={tiles.ready} />
      </section>

      <div>
        <h1 className="text-3xl">Categories ({shownCats.length === cats.length ? cats.length : `${shownCats.length} of ${cats.length}`})</h1>
        {sp.error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{sp.error}</p>}
        <form action={saveCategory} className="mt-4 flex flex-wrap gap-2">
          <input required name="name" placeholder="New category name" className="input max-w-xs" />
          <input name="image" placeholder="Image URL (optional)" className="input max-w-xs" />
          <input name="sortOrder" type="number" placeholder="Order" className="input w-24" />
          <MarketChecks />
          <div className="basis-full"><TileImage /></div>
          <button className="btn">Add</button>
        </form>
        <div className="mt-6 border-t pt-2">
          <AdminFilters
            action="/admin/categories"
            values={sp}
            keep={{ cq: sp.cq, cpage: sp.cpage }}
            search={{ name: 'q', placeholder: 'Search categories' }}
            selects={[{ name: 'market', label: 'Any market', options: [['pk', 'Pakistan'], ['world', 'Worldwide']] }]}
          />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="atable w-full text-left text-sm">
            <tbody>
              {catList.rows.map((c) => (
                <tr key={c.id} className="border-b">
                  <td className="ablock py-2">
                    <form key={`${c.name}-${c.inPakistan}-${c.isWorldwide}-${c.image}`} action={saveCategory} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={c.id} />
                      <input name="name" aria-label="Name" defaultValue={c.name} className="input md:!w-32" />
                      <input name="image" aria-label="Image URL" placeholder="Image URL" defaultValue={c.image || ''} className="input md:!w-32" />
                      <input name="sortOrder" type="number" aria-label="Order" defaultValue={c.sortOrder} className="input !w-20 md:!w-16" />
                      <MarketChecks row={c} />
                      <button className="btn-outline !px-4 !py-2">Save</button>
                      <div className="basis-full"><TileImage current={c.image} /></div>
                    </form>
                  </td>
                  <td className="acount"><Link href={`/admin/products?category=${c.id}`} className="text-neutral-500 underline">{c._count.products} products</Link></td>
                  <td className="adelete"><form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><button className="text-red-600 underline">Delete</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!shownCats.length && <p className="py-6 text-center text-sm text-neutral-500">No categories match.</p>}
        <Pagination info={catList} path="/admin/categories" params={sp} scroll={false} />
      </div>

      <div>
        <h2 className="text-3xl">Collections ({shownCols.length === cols.length ? cols.length : `${shownCols.length} of ${cols.length}`})</h2>
        <form action={saveCollection} className="mt-4 flex flex-wrap gap-2">
          <input required name="name" placeholder="New collection name" className="input max-w-xs" />
          <input name="description" placeholder="Description" className="input max-w-sm" />
          <input name="image" placeholder="Image URL (optional)" className="input max-w-xs" />
          <div className="basis-full"><TileImage /></div>
          <button className="btn">Add</button>
        </form>
        <div className="mt-6 border-t pt-2">
          <AdminFilters
            action="/admin/categories"
            values={sp}
            keep={{ q: sp.q, market: sp.market, page: sp.page }}
            search={{ name: 'cq', placeholder: 'Search collections' }}
          />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="atable w-full text-left text-sm">
            <tbody>
              {colList.rows.map((c) => (
                <tr key={c.id} className="border-b">
                  <td className="ablock py-2">
                    <form key={c.image} action={saveCollection} className="flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={c.id} />
                      <input name="name" aria-label="Name" defaultValue={c.name} className="input md:max-w-xs" />
                      <input name="description" aria-label="Description" placeholder="Description" defaultValue={c.description || ''} className="input md:max-w-sm" />
                      <input name="image" aria-label="Image URL" placeholder="Image URL" defaultValue={c.image || ''} className="input md:max-w-[10rem]" />
                      <button className="btn-outline !px-4 !py-2">Save</button>
                      <div className="basis-full"><TileImage current={c.image} /></div>
                    </form>
                  </td>
                  <td className="acount"><Link href={`/admin/products?collection=${c.id}`} className="text-neutral-500 underline">{c._count.products} products</Link></td>
                  <td className="adelete"><form action={deleteCollection}><input type="hidden" name="id" value={c.id} /><button className="text-red-600 underline">Delete</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!shownCols.length && <p className="py-6 text-center text-sm text-neutral-500">No collections match.</p>}
        <Pagination info={colList} path="/admin/categories" params={sp} name="cpage" scroll={false} />
      </div>
    </div>
  );
}
