'use client';
import { useState } from 'react';
import { ONE_SIZE } from '@/lib/sizes';

// Stock or sizes when adding another colour to an existing product.
export default function AddColourSizes({ baseHasSizes = true, emptyStock = '', defaultStock = 0 }) {
  const hasSizes = baseHasSizes !== false;
  const [stock, setStock] = useState(defaultStock);

  if (hasSizes) {
    return (
      <div>
        <label className="label" htmlFor="new-sizes">US sizes & stock (size:stock)</label>
        <textarea id="new-sizes" name="sizes" rows={6} defaultValue={emptyStock} placeholder={'7:10\n8:10'} className="input font-mono" />
      </div>
    );
  }

  return (
    <span>
      <input type="hidden" name="sizes" value={`${ONE_SIZE}:${stock}`} />
      <label className="label" htmlFor="new-stock">Stock</label>
      <input id="new-stock" type="number" name="stock" min={0} value={stock} onChange={(e) => setStock(Math.max(0, parseInt(e.target.value) || 0))} className="input max-w-xs" />
    </span>
  );
}