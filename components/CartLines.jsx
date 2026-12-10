'use client';
import Link from 'next/link';
import { isOneSize, sizeLabel } from '@/lib/sizes';
import { useCart } from './CartProvider';
import { BagIcon } from './Icons';
import { money } from '@/lib/utils';

export function RemovedNotice() {
  const { removed } = useCart();
  if (!removed.length) return null;
  return (
    <p role="alert" className="rounded-xl bg-red-50 p-3 text-left text-xs text-red-700">
      Removed from your cart because it is not available to you: {removed.join(', ')}.
    </p>
  );
}

export function EmptyCart({ onShop }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 py-20 text-center">
      <RemovedNotice />
      <BagIcon size={36} className="text-brand-accent" />
      <p className="font-semibold">Your cart is empty</p>
      <p className="text-xs text-brand/55">Once you add a pair, it will show up here.</p>
      <Link href="/collections/all" onClick={onShop} className="btn mt-2">Start shopping</Link>
    </div>
  );
}

export function CartLines({ onNavigate }) {
  const { items, setQty, remove, currency } = useCart();
  return (
    <div className="space-y-4">
      <RemovedNotice />
      <p className="rounded-xl bg-brand-soft p-3 text-xs"><b>Free delivery</b> on this order.</p>
      {items.map((it) => (
        <div key={it.productId + it.size} className="flex gap-3">
          <img src={it.image} alt={it.name} className="h-20 w-20 rounded-xl bg-brand-soft object-cover" />
          <div className="min-w-0 flex-1 text-sm">
            <Link href={`/products/${it.slug}`} onClick={onNavigate} className="font-semibold">{it.name}</Link>
            <p className="text-xs text-brand/55">{it.color && `${it.color} · `}{!isOneSize(it.size) && <>Size {sizeLabel(it.size)}</>}</p>
            <div className="mt-2 flex items-center gap-3">
              <div className="flex items-center rounded-full border">
                <button className="px-3 py-0.5" onClick={() => setQty(it.productId, it.size, it.qty - 1)} aria-label="Decrease quantity">−</button>
                <span className="min-w-[1.5rem] text-center text-xs">{it.qty}</span>
                <button className="px-3 py-0.5" onClick={() => setQty(it.productId, it.size, it.qty + 1)} aria-label="Increase quantity">+</button>
              </div>
              <button className="text-xs text-brand/55 underline" onClick={() => remove(it.productId, it.size)}>Remove</button>
            </div>
          </div>
          <div className="text-sm font-semibold">{money(it.price * it.qty, it.currency || currency)}</div>
        </div>
      ))}
    </div>
  );
}

export function Totals() {
  const { subtotal, currency } = useCart();
  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal, currency)}</span></div>
      <div className="flex justify-between"><span>Delivery</span><span>Free</span></div>
      <div className="flex justify-between text-base font-bold"><span>Total</span><span>{money(subtotal, currency)}</span></div>
    </div>
  );
}
