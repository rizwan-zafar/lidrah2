'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import { money } from '@/lib/utils';
import { RemovedNotice } from '@/components/CartLines';

export default function CheckoutForm({ user }) {
  const { items, subtotal, currency, clear, revalidate } = useCart();
  const abroad = currency === 'USD';
  const router = useRouter();
  const [f, setF] = useState({ name: user.name || '', email: user.email || '', phone: user.phone || '', address: '', city: '', country: '', notes: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...f, items: items.map((i) => ({ productId: i.productId, size: i.size, qty: i.qty })) }),
    });
    const d = await r.json();
    setBusy(false);
    if (r.status === 401) {
      // the session ended: sign in again, the cart is kept
      window.location.href = '/account/login?next=/checkout';
      return;
    }
    if (!r.ok) {
      if (d.unavailable) revalidate();
      return setErr(d.error || 'Could not place order');
    }
    clear();
    router.push(`/order/${d.orderNo}`);
  };

  if (items.length === 0)
    return (
      <div className="container-x py-24 text-center">
        <RemovedNotice />
        <h1 className="text-3xl">Your cart is empty</h1>
        <Link href="/collections/all" className="btn mt-6">Continue shopping</Link>
      </div>
    );

  return (
    <div className="container-x py-10">
      <h1 className="text-4xl">Checkout</h1>
      <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <RemovedNotice />
          <div><label className="label">Full name *</label><input required className="input" value={f.name} onChange={set('name')} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Email *</label><input required type="email" className="input" value={f.email} onChange={set('email')} /></div>
            <div><label className="label">Phone *</label><input required className="input" value={f.phone} onChange={set('phone')} /></div>
          </div>
          <div><label className="label">Address *</label><input required className="input" value={f.address} onChange={set('address')} /></div>
          <div><label className="label">City *</label><input required className="input" value={f.city} onChange={set('city')} /></div>
          {abroad && <div><label className="label">Country *</label><input required maxLength={60} autoComplete="country-name" className="input" value={f.country} onChange={set('country')} /></div>}
          <div><label className="label">Order notes</label><textarea className="input" rows={3} value={f.notes} onChange={set('notes')} /></div>
          <p className="rounded-xl bg-brand-soft p-3 text-sm">Order will be placed as <strong>Cash on delivery</strong>.</p>
          {err && <p className="text-sm text-red-600">{err}</p>}
        </div>

        <aside className="h-fit space-y-3 rounded-2xl bg-brand-soft p-6 text-sm">
          <h2 className="text-xl">Order summary</h2>
          {items.map((i) => (
            <div key={i.productId + i.size} className="flex justify-between gap-2">
              <span>{i.name} <span className="text-neutral-500">({i.color && `${i.color}, `}{i.size}) × {i.qty}</span></span>
              <span>{money(i.price * i.qty, i.currency || currency)}</span>
            </div>
          ))}
          <hr />
          <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal, currency)}</span></div>
          <div className="flex justify-between"><span>Delivery</span><span>Free</span></div>
          <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{money(subtotal, currency)}</span></div>
          <button disabled={busy} className="btn w-full">{busy ? 'Placing order…' : 'Place order'}</button>
        </aside>
      </form>
    </div>
  );
}
