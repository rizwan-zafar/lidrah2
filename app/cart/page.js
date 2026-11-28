'use client';
import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import { CartLines, EmptyCart, Totals } from '@/components/CartLines';

export default function Cart() {
  const { items } = useCart();
  if (!items.length) return <EmptyCart />;
  return (
    <div className="wrap sec">
      <h1 className="h2">Your cart</h1>
      <span className="rule" />
      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_280px]">
        <CartLines />
        <aside className="h-fit rounded-2xl bg-brand-soft p-5">
          <Totals />
          <Link href="/checkout" className="btn mt-4 w-full">Checkout</Link>
          <Link href="/collections/all" className="mt-3 block text-center text-xs underline">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
