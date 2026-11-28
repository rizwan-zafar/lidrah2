'use client';
import Link from 'next/link';
import { useCart } from './CartProvider';
import { CartLines, EmptyCart, Totals } from './CartLines';
import { CloseIcon } from './Icons';

export default function CartDrawer() {
  const { items, count, open, setOpen } = useCart();
  const close = () => setOpen(false);
  if (!open) return null;
  return (
    <div className="overlay">
      <div className="scrim" onClick={close} />
      <aside className="sheet" role="dialog" aria-label="Your cart">
        <div className="sheet-head">
          Your cart{count > 0 && ` (${count})`}
          <button className="icon-btn" onClick={close} aria-label="Close cart"><CloseIcon /></button>
        </div>
        {items.length === 0 ? (
          <EmptyCart onShop={close} />
        ) : (
          <>
            <div className="sheet-body !pt-4"><CartLines onNavigate={close} /></div>
            <div className="border-t p-5">
              <Totals />
              <Link href="/checkout" onClick={close} className="btn mt-4 w-full">Checkout</Link>
              <Link href="/cart" onClick={close} className="mt-3 block text-center text-xs underline">View cart</Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
