import Link from 'next/link';
import { imgs } from '@/lib/utils';
import { addColour } from '../../actions';
import PhotoPicker from './PhotoPicker';

// All colours of one product, plus a form to add another
export default function ColourPanel({ product, colours }) {
  const emptyStock = product.variants.map((v) => `${v.size}:0`).join('\n');
  return (
    <section id="colours" className="mt-6 scroll-mt-28 rounded-2xl border border-neutral-200 bg-white p-5">
      <h2 className="text-2xl">Colours</h2>
      <p className="mt-1 text-sm text-neutral-500">Each colour has its own photos, stock and SKU. Customers switch between them on the product page.</p>

      <div className="mt-4 flex flex-wrap gap-3">
        {colours.map((c) => {
          const stock = c.variants.reduce((sum, v) => sum + v.stock, 0);
          return (
            <Link key={c.id} href={`/admin/products/${c.id}`} aria-current={c.id === product.id ? 'page' : undefined} className={`w-28 rounded-xl border-2 p-2 text-center text-xs ${c.id === product.id ? 'border-brand-accent bg-brand-soft' : 'border-neutral-200 hover:border-brand-accent'}`}>
              <img src={imgs(c)[0]} alt="" className={`aspect-square w-full rounded-lg object-cover ${c.isActive ? '' : 'opacity-40'}`} />
              <span className="mt-1 block truncate font-semibold">{c.color || 'No colour name'}</span>
              <span className="block text-neutral-500">{c.isActive ? `${stock} in stock` : 'Hidden'}</span>
            </Link>
          );
        })}
      </div>

      {!product.color && <p className="mt-3 text-sm text-red-700">This product has no colour name yet. Fill in “Colour” below and save before adding more.</p>}

      <details className="mt-4">
        <summary className="btn-outline cursor-pointer list-none">+ Add colour</summary>
        <form action={addColour} className="mt-4 space-y-4 border-t pt-4">
          <input type="hidden" name="baseId" value={product.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="new-colour">Colour name</label><input required id="new-colour" name="color" placeholder="e.g. Black" className="input" /></div>
            <div><label className="label" htmlFor="new-sku">SKU (optional)</label><input id="new-sku" name="sku" placeholder="Created automatically" className="input" /></div>
          </div>
          <div><label className="label" htmlFor="new-files">Upload photos of this colour (square, 1600 × 1600 px)</label><PhotoPicker /></div>
          <div><label className="label" htmlFor="new-images">…or image URLs (one per line)</label><textarea id="new-images" name="images" rows={2} className="input" /></div>
          <div><label className="label" htmlFor="new-sizes">Sizes & stock (size:stock)</label><textarea id="new-sizes" name="sizes" rows={6} defaultValue={emptyStock} placeholder={'40:10\n41:10'} className="input font-mono" /></div>
          <p className="text-xs text-neutral-500">Name, price, description, category and collections are copied from “{product.color || product.name}”.</p>
          <button className="btn">Save new colour</button>
        </form>
      </details>
    </section>
  );
}
