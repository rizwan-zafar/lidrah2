import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { money, imgs } from '@/lib/utils';
import { deleteProduct, fillUsdPrices } from '../actions';
import { marketLabel } from '@/lib/availability';
import AdminFilters from '@/components/AdminFilters';
import ConfirmButton from '@/components/ConfirmButton';
import { matches, readParams } from '@/lib/filters';
import { isHandmade } from '@/lib/handmade';
import Pagination from '@/components/Pagination';
import { pageOf } from '@/lib/pagination';

const LOW_STOCK = 5;
const stockOf = (p) => p.variants.reduce((s, v) => s + v.stock, 0);
const STOCK = { in: (n) => n > 0, low: (n) => n > 0 && n <= LOW_STOCK, out: (n) => n === 0 };
const SORTS = {
  name: (a, b) => a.name.localeCompare(b.name),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  stock: (a, b) => stockOf(a) - stockOf(b),
};

export default async function AdminProducts(props) {
  const sp = readParams(await props.searchParams);
  const [products, categories, collections] = await Promise.all([
    prisma.product.findMany({ include: { category: true, variants: true, collections: { select: { id: true } } }, orderBy: { id: 'desc' } }),
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    prisma.collection.findMany({ orderBy: { name: 'asc' } }),
  ]);
  const unpriced = products.filter((p) => p.isWorldwide && !p.priceUsdCents).length;
  const shown = products.filter((p) =>
    matches(sp.q, p.name, p.sku, p.color, p.category?.name) &&
    (!sp.category || (sp.category === 'none' ? !p.categoryId : String(p.categoryId) === sp.category)) &&
    (!sp.collection || p.collections.some((c) => String(c.id) === sp.collection)) &&
    (!sp.gender || p.gender === sp.gender) &&
    (!sp.handmade || isHandmade(p) === (sp.handmade === 'yes')) &&
    (!sp.status || p.isActive === (sp.status === 'active')) &&
    (sp.market !== 'pk' || p.inPakistan) &&
    (sp.market !== 'world' || p.isWorldwide) &&
    (sp.market !== 'unpriced' || (p.isWorldwide && !p.priceUsdCents)) &&
    (!STOCK[sp.stock] || STOCK[sp.stock](stockOf(p)))
  );
  if (SORTS[sp.sort]) shown.sort(SORTS[sp.sort]);
  const list = pageOf(shown, sp.page, 20);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Products ({shown.length === products.length ? products.length : `${shown.length} of ${products.length}`})</h1>
        <Link href="/admin/products/new" className="btn">Add product</Link>
      </div>
      {unpriced > 0 && (
        <form action={fillUsdPrices} className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <p><b>{unpriced} products are ticked Worldwide but have no US$ price</b>, so visitors outside Pakistan cannot see them.</p>
          <p className="mt-1 text-neutral-600">Add prices one by one, or work them all out from your exchange rate (rounded up to whole dollars).</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label htmlFor="rate">Rupees per US$1</label>
            <input id="rate" required type="number" name="rate" min="1" step="0.01" className="input !w-32" />
            <button className="btn !py-2">Fill missing prices</button>
          </div>
        </form>
      )}
      <AdminFilters
        action="/admin/products"
        values={sp}
        search={{ name: 'q', placeholder: 'Search name, SKU, colour or category' }}
        selects={[
          { name: 'category', label: 'All categories', options: [...categories.map((c) => [String(c.id), c.name]), ['none', 'No category']] },
          { name: 'collection', label: 'All collections', options: collections.map((c) => [String(c.id), c.name]) },
          { name: 'gender', label: 'All genders', options: [['MEN', 'Men'], ['WOMEN', 'Women'], ['KIDS', 'Kids'], ['UNISEX', 'Unisex']] },
          { name: 'handmade', label: 'Hand Made or not', options: [['yes', 'Hand Made only'], ['no', 'Not Hand Made']] },
          { name: 'status', label: 'Any status', options: [['active', 'Active'], ['hidden', 'Hidden']] },
          { name: 'stock', label: 'Any stock', options: [['in', 'In stock'], ['low', `Low stock (1–${LOW_STOCK})`], ['out', 'Out of stock']] },
          { name: 'market', label: 'Any market', options: [['pk', 'Pakistan'], ['world', 'Worldwide'], ['unpriced', 'Missing US$ price']] },
          { name: 'sort', label: 'Newest first', options: [['name', 'Name A–Z'], ['price-asc', 'Price (Rs.), low to high'], ['price-desc', 'Price (Rs.), high to low'], ['stock', 'Stock, low to high']] },
        ]}
      />
      <div className="mt-6 overflow-x-auto">
        <table className="atable w-full text-left text-sm">
          <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2"></th><th>Name</th><th>Colours</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Availability</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {list.rows.map((p) => (
              <tr key={p.id} className="border-b">
                <td className="aimg py-2"><img src={imgs(p)[0]} alt="" className="h-10 w-10 object-cover" /></td>
                <td className="atitle"><Link className="underline" href={`/admin/products/${p.id}`}>{p.name}</Link><div className="text-xs text-neutral-400">{p.color ? `${p.color} · ` : ''}{p.sku}</div>{isHandmade(p) && <div className="text-xs font-semibold text-brand-accent">✦ Hand Made</div>}</td>
                <td data-label="Colours">{products.filter((x) => x.name === p.name && x.gender === p.gender).length}</td>
                <td data-label="Category">{p.category?.name || '—'}</td>
                <td data-label="Price" className="whitespace-nowrap">
                  <div>
                    {p.inPakistan && <div>{money(p.price)}</div>}
                    {p.isWorldwide && (p.priceUsdCents ? <div>{money(p.priceUsdCents, 'USD')}</div> : <div className="text-xs text-red-600">No US$ price</div>)}
                  </div>
                </td>
                <td data-label="Stock">{stockOf(p)}</td>
                <td data-label="Status">{p.isActive ? 'Active' : 'Hidden'}</td>
                <td data-label="Availability">
                  <div>
                    {marketLabel(p)}
                    {p.category && ((p.inPakistan && !p.category.inPakistan) || (p.isWorldwide && !p.category.isWorldwide)) && <div className="text-xs text-neutral-400">limited by category</div>}
                  </div>
                </td>
                <td className="aactions">
                  <div className="flex items-center justify-end gap-4 whitespace-nowrap">
                    <Link href={`/admin/products/${p.id}#colours`} className="text-brand-accent underline">Add / edit</Link>
                    <form action={deleteProduct}><input type="hidden" name="id" value={p.id} /><ConfirmButton message={`Delete ${p.name}${p.color ? ` (${p.color})` : ''} for good? This cannot be undone.`}>Delete</ConfirmButton></form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!shown.length && <p className="py-10 text-center text-sm text-neutral-500">No products match.</p>}
      <Pagination info={list} path="/admin/products" params={sp} />
    </div>
  );
}
