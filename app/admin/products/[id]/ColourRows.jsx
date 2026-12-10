'use client';
import { useRef, useState } from 'react';
import PhotoPicker from './PhotoPicker';

// Extra colours entered while creating a product. Each row becomes its own colour.
export default function ColourRows() {
  const [rows, setRows] = useState([]);
  const next = useRef(1);

  const formHasSizes = (form) => form?.elements?.hasSizes?.checked !== false;

  const add = (e) => {
    const form = e.currentTarget.form;
    const hasSizes = formHasSizes(form);
    const sizes = hasSizes ? form.elements.sizes?.value : '';
    const stock = !hasSizes ? form.elements.stock?.value : '';
    const key = next.current++;
    setRows((list) => [...list, { key, hasSizes, sizes, stock }]);
  };

  return (
    <fieldset className="rounded-2xl border border-neutral-200 bg-white p-5">
      <legend className="px-2 font-display text-2xl">More colours</legend>
      <p className="text-sm text-neutral-500">The fields above are the first colour. Add a row for each other colour; they are all saved together.</p>

      {rows.map((row, i) => (
        <div key={row.key} className="mt-4 space-y-3 rounded-xl border border-neutral-200 p-4">
          <input type="hidden" name="extra" value={row.key} />
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Colour {i + 2}</p>
            <button type="button" className="text-sm text-red-600 underline" onClick={() => setRows((list) => list.filter((r) => r.key !== row.key))}>Remove</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label" htmlFor={`color_${row.key}`}>Colour name</label><input required id={`color_${row.key}`} name={`color_${row.key}`} placeholder="e.g. Black" className="input" /></div>
            <div><label className="label" htmlFor={`sku_${row.key}`}>SKU (optional)</label><input id={`sku_${row.key}`} name={`sku_${row.key}`} placeholder="Created automatically" className="input" /></div>
          </div>
          <div><label className="label" htmlFor={`files_${row.key}`}>Upload photos of this colour (square, 1600 × 1600 px)</label><PhotoPicker name={`files_${row.key}`} /></div>
          <div><label className="label" htmlFor={`images_${row.key}`}>…or image URLs (one per line)</label><textarea id={`images_${row.key}`} name={`images_${row.key}`} rows={2} className="input" /></div>
          {row.hasSizes ? (
            <div><label className="label" htmlFor={`sizes_${row.key}`}>US sizes & stock (size:stock)</label><textarea id={`sizes_${row.key}`} name={`sizes_${row.key}`} rows={4} defaultValue={row.sizes} placeholder={'7:10\n8:10'} className="input font-mono" /></div>
          ) : (
            <div><label className="label" htmlFor={`stock_${row.key}`}>Stock</label><input id={`stock_${row.key}`} type="number" name={`stock_${row.key}`} min={0} defaultValue={row.stock} className="input max-w-xs" /></div>
          )}
        </div>
      ))}

      <button type="button" className="btn-outline mt-4" onClick={add}>+ Add another colour</button>
    </fieldset>
  );
}