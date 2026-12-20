'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import { money } from '@/lib/utils';
import { lineItemLabel } from '@/lib/sizes';

const cartItemName = (i) => `${i.name}${i.color ? ` (${i.color})` : ''}`;
import { RemovedNotice } from '@/components/CartLines';
import { WhatsAppIcon } from '@/components/Icons';
import { WHATSAPP_URL } from '@/lib/contact';
import ForeignAddress from './ForeignAddress';

export default function CheckoutForm({ user, guest = false, payment, cancelled, countries = [] }) {
  const { items, subtotal, currency, clear, revalidate } = useCart();
  const abroad = currency === 'USD';
  const router = useRouter();
  // filled from the profile; country, state and ZIP are only shown for orders abroad
  const [f, setF] = useState({
    name: user.name || '', email: user.email || '', phone: user.phone || '', address: user.address || '', address2: user.address2 || '', city: user.city || '',
    state: user.state || '', postalCode: user.postalCode || '', country: user.country || '', notes: '',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  // a state or ZIP belongs to its country, so choosing another country clears them
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value, ...(k === 'country' && { state: '', postalCode: '' }) });

  // back from Stripe without paying: release the held stock
  useEffect(() => {
    if (cancelled) fetch(`/api/orders/${cancelled}/cancel`, { method: 'POST' }).catch(() => {});
  }, [cancelled]);
  // the browser's Back button can restore this page with the button still disabled
  useEffect(() => {
    const restore = () => setBusy(false);
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  const whatsappOrder = () => {
    const list = items.map((i) => `• ${lineItemLabel(cartItemName(i), i.size, i.qty)}`).join('\n');
    return `${WHATSAPP_URL}?text=${encodeURIComponent(`Hello Lidrah, I would like to order:\n${list}\nTotal: ${money(subtotal, currency)}\nName: ${f.name}`)}`;
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch('/api/orders', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...f, items: items.map((i) => ({ productId: i.productId, size: i.size, qty: i.qty })) }),
    });
    const d = await r.json();
    if (!d.url) setBusy(false);
    if (r.status === 401 && !guest) {
      // the session ended: sign in again, the cart is kept
      window.location.href = '/account/login?next=/checkout';
      return;
    }
    if (d.verify) return window.location.reload(); // shows how to confirm the email
    if (!r.ok) {
      if (d.unavailable) revalidate();
      return setErr(d.error || 'Could not place order');
    }
    if (d.url) {
      // the cart is emptied only after the payment succeeds
      localStorage.setItem('lidrah_pending_order', d.orderNo);
      window.location.href = d.url;
      return;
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

  if (payment === 'whatsapp')
    return (
      <div className="container-x max-w-xl py-16">
        <h1 className="text-4xl">Checkout</h1>
        <p className="mt-4 text-sm leading-7">Card payment is coming soon. Send us your order on WhatsApp and we will arrange payment and delivery with you.</p>
        <ul className="mt-6 space-y-2 rounded-2xl bg-brand-soft p-6 text-sm">
          {items.map((i) => (
            <li key={i.productId + i.size} className="flex justify-between gap-3">
              <span>{lineItemLabel(cartItemName(i), i.size, i.qty)}</span>
              <span>{money(i.price * i.qty, i.currency || currency)}</span>
            </li>
          ))}
          <li className="flex justify-between border-t pt-2 font-semibold"><span>Total</span><span>{money(subtotal, currency)}</span></li>
        </ul>
        <a href={whatsappOrder()} target="_blank" rel="noreferrer" className="btn mt-6 w-full"><WhatsAppIcon size={18} /> Order on WhatsApp</a>
      </div>
    );

  return (
    <div className="container-x py-10">
      <h1 className="text-4xl">Checkout</h1>
      <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <RemovedNotice />
          {cancelled && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">Payment was not completed. Your cart is saved, so you can try again.</p>}
          <div><label className="label">Full name *</label><input required className="input" value={f.name} onChange={set('name')} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="email">Email{guest ? ' *' : ''}</label>
              {guest
                ? <input id="email" required type="email" autoComplete="email" aria-describedby="email-note" className="input" value={f.email} onChange={set('email')} />
                : <input id="email" readOnly type="email" aria-describedby="email-note" className="input !bg-neutral-100 text-neutral-500" value={f.email} />}
              <p id="email-note" className="mt-1 text-xs text-neutral-500">{guest ? 'Order updates are sent here.' : 'Your account email. Order updates are sent here.'}</p>
            </div>
            <div><label className="label">Phone *</label><input required className="input" value={f.phone} onChange={set('phone')} /></div>
          </div>
          {abroad ? <ForeignAddress f={f} set={set} countries={countries} /> : (
            <>
              <div><label className="label">Address *</label><input required className="input" value={f.address} onChange={set('address')} /></div>
              <div><label className="label">City *</label><input required className="input" value={f.city} onChange={set('city')} /></div>
            </>
          )}
          <div><label className="label">Order notes</label><textarea className="input" rows={3} value={f.notes} onChange={set('notes')} /></div>
          {guest
            ? <p className="text-xs text-neutral-500">Checking out as a guest. Already have an account? <Link href="/account/login?next=/checkout" className="underline">Log in</Link></p>
            : <p className="text-xs text-neutral-500">Your phone and delivery address are saved to your profile for next time.</p>}
          <p className="rounded-xl bg-brand-soft p-3 text-sm">
            {payment === 'card'
              ? <><strong>Pay by card.</strong> You will enter your card details on Stripe's secure payment page.</>
              : <>Order will be placed as <strong>Cash on delivery</strong>.</>}
          </p>
          {err && <p className="text-sm text-red-600">{err}</p>}
        </div>

        <aside className="h-fit space-y-3 rounded-2xl bg-brand-soft p-6 text-sm">
          <h2 className="text-xl">Order summary</h2>
          {items.map((i) => (
            <div key={i.productId + i.size} className="flex justify-between gap-2">
              <span>{lineItemLabel(cartItemName(i), i.size, i.qty)}</span>
              <span>{money(i.price * i.qty, i.currency || currency)}</span>
            </div>
          ))}
          <hr />
          <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal, currency)}</span></div>
          <div className="flex justify-between"><span>Delivery</span><span>Free</span></div>
          <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{money(subtotal, currency)}</span></div>
          <button disabled={busy} className="btn w-full">{busy ? 'Please wait…' : payment === 'card' ? 'Continue to payment' : 'Place order'}</button>
        </aside>
      </form>
    </div>
  );
}
