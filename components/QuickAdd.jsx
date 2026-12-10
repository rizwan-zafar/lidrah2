'use client';
import { useState } from 'react';
import { useCart } from './CartProvider';
import FootLength from './FootLength';
import { CloseIcon } from './Icons';
import { footLengths, ONE_SIZE, sizeLabel, variantSystem } from '@/lib/sizes';

// "Add to cart" on home cards: adds straight away for one-size items, otherwise asks for a size first.
// A shoe size with a known foot length is shown with it, and added on a second press.
export default function QuickAdd({ product, variants, gender, hasSizes = true }) {
  const { add } = useCart();
  const [picking, setPicking] = useState(false);
  const [size, setSize] = useState('');
  const inStock = variants.filter((v) => v.stock > 0);
  const put = (chosen) => { add({ ...product, size: chosen }); setPicking(false); setSize(''); };
  // with nothing to show (no chart for this size), picking adds straight away
  const pick = (chosen) => (footLengths(gender, chosen).length ? setSize(chosen) : put(chosen));

  const close = () => { setPicking(false); setSize(''); };

  return (
    <>
      {/* the button keeps its place under the panel, so no card changes height */}
      <button className={`pill pill-blue mt-3 w-full ${picking ? 'invisible' : ''}`} disabled={!inStock.length} onClick={() => (!hasSizes || variants.length === 1 ? put((!hasSizes ? ONE_SIZE : inStock[0].size)) : setPicking(true))}>
        {inStock.length ? 'Add to cart' : 'Sold out'}
      </button>
      {picking && (
        <div className="qa-panel" role="group" aria-label="Select size" onKeyDown={(e) => e.key === 'Escape' && close()}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold">Select size{variantSystem(inStock) && ` (${variantSystem(inStock) === 'EU' ? 'Euro' : 'US'})`}</p>
            <button type="button" className="grid h-7 w-7 place-items-center rounded-full hover:bg-brand-soft" onClick={close} aria-label="Close size picker"><CloseIcon size={15} /></button>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-1">
            {inStock.map((v) => (
              <button key={v.id} className={`size !min-w-[34px] !px-1 !py-1 !text-[11px] ${size === v.size ? 'on' : ''}`} aria-pressed={size === v.size} onClick={() => pick(v.size)}>{v.size}</button>
            ))}
          </div>
          {size && (
            <>
              <p className="mt-2 text-center text-[11px] leading-4 text-brand/70" role="status"><FootLength gender={gender} size={size} compact /></p>
              <button className="pill pill-blue mt-2 w-full" onClick={() => put(size)}>Add {sizeLabel(size)} to cart</button>
            </>
          )}
        </div>
      )}
    </>
  );
}
