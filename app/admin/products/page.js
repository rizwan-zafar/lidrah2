import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { money, imgs } from '@/lib/utils';
import { deleteProduct, fillUsdPrices } from '../actions';
import { marketLabel } from '@/lib/availability';

export default async function AdminProducts() {
  const products = await prisma.product.findMany({ include: { category: true, variants: true }, orderBy: { id: 'desc' } });
  const unpriced = products.filter((p) => p.isWorldwide && !p.priceUsdCents).length;
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl">Products ({products.length})</h1>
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
      <table className="mt-6 w-full text-left text-sm">
        <thead><tr className="border-b text-xs uppercase text-neutral-500"><th className="py-2"></th><th>Name</th><th>Colours</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Availability</th><th></th></tr></thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className="border-b">
              <td className="py-2"><img src={imgs(p)[0]} alt="" className="h-10 w-10 object-cover" /></td>
              <td><Link className="underline" href={`/admin/products/${p.id}`}>{p.name}</Link><div className="text-xs text-neutral-400">{p.color ? `${p.color} · ` : ''}{p.sku}</div></td>
              <td>
                <Link href={`/admin/products/${p.id}#colours`} className="whitespace-nowrap text-brand-accent underline">
                  {products.filter((x) => x.name === p.name && x.gender === p.gender).length} · Add / edit
                </Link>
              </td>
              <td>{p.category?.name || '—'}</td>
              <td className="whitespace-nowrap">
                {p.inPakistan && <div>{money(p.price)}</div>}
                {p.isWorldwide && (p.priceUsdCents ? <div>{money(p.priceUsdCents, 'USD')}</div> : <div className="text-xs text-red-600">No US$ price</div>)}
              </td>
              <td>{p.variants.reduce((s, v) => s + v.stock, 0)}</td>
              <td>{p.isActive ? 'Active' : 'Hidden'}</td>
              <td>
                {marketLabel(p)}
                {p.category && ((p.inPakistan && !p.category.inPakistan) || (p.isWorldwide && !p.category.isWorldwide)) && <div className="text-xs text-neutral-400">limited by category</div>}
              </td>
              <td>
                <form action={deleteProduct}><input type="hidden" name="id" value={p.id} /><button className="text-red-600 underline">Delete</button></form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
