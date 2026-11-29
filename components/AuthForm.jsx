'use client';
import { useState } from 'react';
import Link from 'next/link';
import { saveWelcome } from './WelcomeToast';

export default function AuthForm({ mode, next = '/account' }) {
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const isReg = mode === 'register';
  // keeps the destination when switching between login and register
  const keep = next === '/account' ? '' : `?next=${encodeURIComponent(next)}`;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch(`/api/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) return setErr(d.error || 'Failed');
    // with a code still to be entered, the welcome waits until the email is confirmed
    if (!d.verify) saveWelcome({ type: mode, name: d.name || f.name });
    // full reload so the server layout re-reads the session cookie
    if (d.verify) return window.location.assign(`/account/verify?next=${encodeURIComponent(next)}`);
    window.location.href = d.role === 'ADMIN' && next === '/account' ? '/admin' : next;
  };

  return (
    <div className="container-x max-w-md py-16">
      <h1 className="text-4xl">{isReg ? 'Create account' : 'Login'}</h1>
      {next === '/checkout' && (
        <p className="mt-4 rounded-xl bg-brand-soft p-3 text-sm" role="status">
          Please {isReg ? 'create an account' : 'log in or create an account'} to place your order. Your cart is saved.
        </p>
      )}
      <form onSubmit={submit} className="mt-6 space-y-4">
        {isReg && <div><label className="label">Name</label><input required className="input" value={f.name} onChange={set('name')} /></div>}
        <div><label className="label">Email</label><input required type="email" className="input" value={f.email} onChange={set('email')} /></div>
        {isReg && <div><label className="label">Phone</label><input className="input" value={f.phone} onChange={set('phone')} /></div>}
        <div><label className="label">Password</label><input required type="password" className="input" value={f.password} onChange={set('password')} /></div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        <button disabled={busy} className="btn w-full">{isReg ? 'Create account' : 'Login'}</button>
      </form>
      <p className="mt-4 text-sm">
        {isReg ? <>Already have an account? <Link className="underline" href={`/account/login${keep}`}>Login</Link></> : <>New here? <Link className="underline" href={`/account/register${keep}`}>Create an account</Link></>}
      </p>
    </div>
  );
}
