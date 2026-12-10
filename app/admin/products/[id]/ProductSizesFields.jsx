'use client';
import { useState } from 'react';

// Sizes textarea for shoes, or a single stock field when hasSizes is off.
export default function ProductSizesFields({ hasSizes: initialHasSizes = true, sizes = '', stock = 0 }) {
  const [hasSizes, setHasSizes] = useState(initialHasSizes !== false);

  return (
    <div className="space-y-3">
      <label className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-sm">
        <input
          type="checkbox"
          name="hasSizes"
          className="mt-1"
          checked={hasSizes}
          onChange={(e) => setHasSizes(e.target.checked)}
        />
        <span>
          <b>This product has sizes (shoes)</b>
          <span className="mt-1 block text-neutral-600">
            Untick for bags, belts, perfume and similar items. Customers will not pick a size; use the description for dimensions or fit.
          </span>
        </span>
      </label>

      {hasSizes ? (
        <div>
          <label className="label">US sizes & stock (one per line, size:stock)</label>
          <textarea name="sizes" rows={5} defaultValue={sizes} placeholder={'7:10\n8:10\n9:5'} className="input font-mono" />
          <p className="mt-1 text-xs leading-5 text-neutral-500">
            Enter <b>US sizes</b>: <code>7:10</code> means US size 7, 10 pairs. Men: US 6 to 13 (Euro 39 to 46, so US = Euro − 33). Women: US 5 to 12 (Euro 35 to 42, so US = Euro − 30).
            Numbers of 20 or more are shown to customers as Euro sizes.{' '}
            <a href="/pages/shoe-size-guide" target="_blank" className="underline">Open the size chart</a>
          </p>
        </div>
      ) : (
        <div>
          <label className="label" htmlFor="product-stock">Stock</label>
          <input id="product-stock" type="number" name="stock" min={0} defaultValue={stock} className="input max-w-xs" />
          <p className="mt-1 text-xs text-neutral-500">Total units available. No size is shown on the shop.</p>
        </div>
      )}
    </div>
  );
}