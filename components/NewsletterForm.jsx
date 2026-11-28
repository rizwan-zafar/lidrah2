'use client';
import { useState } from 'react';

export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      const r = await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      const d = await r.json();
      setMsg(r.ok ? 'Thanks for subscribing!' : d.error || 'Something went wrong');
      if (r.ok) setEmail('');
    } catch {
      setMsg('Something went wrong');
    }
  };
  return (
    <>
      <form onSubmit={submit} className="ftr-form">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" aria-label="Email" />
        <button>Sign up</button>
      </form>
      {msg && <p className="mt-2 text-xs" role="status">{msg}</p>}
    </>
  );
}
