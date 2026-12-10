import Link from 'next/link';
import { imgs } from '@/lib/utils';
import { addColour, deleteColour } from '../../actions';
import ConfirmButton from '@/components/ConfirmButton';
import PhotoPicker from './PhotoPicker';
import { ONE_SIZE } from '@/lib/sizes';
import AddColourSizes from './AddColourSizes';

// All colours of one product, plus a form to add another
export default function ColourPanel({ product, colours }) {
  const emptyStock = product.variants.map((v) => `${v.size}:0`).join('\n');
  const defaultStock = product.hasSizes === false ? (product.variants.find((v) => v.size === ONE_SIZE)?.stock ?? 0) : 0;
  return (
    <section id="colours" className="mt-6 scroll-mt-28 rounded-2xl border border-neutral-200 bg-white p-5">
      <h2 className="text-2xl">Colours</h2>
      <p className="mt-1 text-sm text-neutral-500">Each colour has its own photos, stock and SKU. Customers switch between them on the product page. <b>Edit</b> opens that colour’s details below.</p>

      <div className="mt-4 flex flex-wrap gap-3">
        {colours.map((c) => {
          const stock = c.variants.reduce((sum, v) => sum + v.stock, 0);
          const label = c.color || 'No colour name';
          const warning = colours.length > 1
            ? `Delete the colour “${label}” of ${c.name}? Its photos list and stock are removed for good. Past orders keep their details.`
            : `“${label}” is the only colour, so this deletes the whole product “${c.name}”. This cannot be undone.`;
          return (
            <div key={c.id} className="w-28">
            <Link href={`/admin/products/${c.id}`} aria-current={c.id === product.id ? 'page' : undefined} className={`block rounded-xl border-2 p-2 text-center text-xs ${c.id === product.id ? 'border-brand-accent bg-brand-soft' : 'border-neutral-200 hover:border-brand-accent'}`}>
              <img src={imgs(c)[0]} alt="" className={`aspect-square w-full rounded-lg object-cover ${c.isActive ? '' : 'opacity-40'}`} />
              <span className="mt-1 block truncate font-semibold">{c.color || 'No colour name'}</span>
              <span className="block text-neutral-500">{c.isActive ? `${stock} in stock` : 'Hidden'}</span>
            </Link>
              <div className="mt-1.5 flex justify-center gap-3 text-xs">
                <Link href={`/admin/products/${c.id}#details`} className="text-brand-accent underline" aria-label={`Edit colour ${label}`}>Edit</Link>
                <form action={deleteColour}>
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="openId" value={product.id} />
                  <ConfirmButton message={warning}>Delete</ConfirmButton>
                </form>
              </div>
            </div>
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
          <AddColourSizes baseHasSizes={product.hasSizes} emptyStock={emptyStock} defaultStock={defaultStock} />
          <p className="text-xs text-neutral-500">Name, price, description, category and collections are copied from “{product.color || product.name}”.</p>
          <button className="btn">Save new colour</button>
        </form>
      </details>
    </section>
  );
}
