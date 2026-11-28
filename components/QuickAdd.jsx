'use client';
import { useState } from 'react';
import { useCart } from './CartProvider';

// "Add to cart" on home cards: adds straight away for one-size items, otherwise asks for a size first
export default function QuickAdd({ product, variants }) {
  const { add } = useCart();
  const [picking, setPicking] = useState(false);
  const inStock = variants.filter((v) => v.stock > 0);
  const put = (size) => { add({ ...product, size }); setPicking(false); };

  if (picking)
    return (
      <div className="mt-3 flex flex-wrap justify-center gap-1" role="group" aria-label="Select size">
        {inStock.map((v) => <button key={v.id} className="size !min-w-[34px] !px-1 !py-1 !text-[11px]" onClick={() => put(v.size)}>{v.size}</button>)}
      </div>
    );

  return (
    <button className="pill pill-blue mt-3 w-full" disabled={!inStock.length} onClick={() => (variants.length === 1 ? put(inStock[0].size) : setPicking(true))}>
      {inStock.length ? 'Add to cart' : 'Sold out'}
    </button>
  );
}
