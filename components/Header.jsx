'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useCart } from './CartProvider';
import Logo from './Logo';
import { HANDMADE_LABEL, HANDMADE_LINK } from '@/lib/handmade';
import { SearchIcon, UserIcon, BagIcon, MenuIcon, CloseIcon, ChevronIcon } from './Icons';

const SUGGESTED = ['Sliders', 'Sandals', 'Peshawari', 'Sneakers', 'Loafers'];

export default function Header({ user, nav: items, hidden, handmade }) {
  const suggested = SUGGESTED.filter((term) => !hidden.includes(term.toLowerCase()));
  const { count, setOpen } = useCart();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [panel, setPanel] = useState(''); // '', 'search' or 'menu'
  const [q, setQ] = useState('');
  const account = user ? '/account' : '/account/login';
  const nav = useRef(null);
  // a dropdown that was just used stays shut until the pointer leaves it
  const [shut, setShut] = useState('');
  const choose = (label) => (e) => {
    if (!e.target.closest('a')) return;
    setShut(label);
    document.activeElement?.blur?.();
  };

  // nudge any dropdown that would stick out past the edge of the window
  useEffect(() => {
    const fit = () => {
      const width = document.documentElement.clientWidth;
      nav.current?.querySelectorAll('.nav-item').forEach((item) => {
        const panel = item.querySelector('.panel');
        if (!panel) return; // a plain link has no dropdown
        const box = item.getBoundingClientRect();
        const left = box.left + box.width / 2 - panel.offsetWidth / 2;
        const clamped = Math.max(16, Math.min(left, width - 16 - panel.offsetWidth));
        panel.style.setProperty('--shift', `${Math.round(clamped - left)}px`);
      });
    };
    fit();
    document.fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [items, handmade]);

  // close overlays and any focused dropdown after navigating
  useEffect(() => {
    setPanel('');
    document.activeElement?.blur?.();
  }, [path, params]);

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setPanel('');
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  const go = (term) => {
    if (!term.trim()) return;
    setPanel('');
    router.push(`/search?q=${encodeURIComponent(term.trim())}`);
  };

  const badge = count > 0 && <span key={count} className="count">{count}</span>;

  return (
    <>
      <header className="hdr">
        <div className="hdr-wrap">
          <Logo />
          <nav ref={nav} className="nav" aria-label="Main navigation">
            {handmade && (
              <Link href={HANDMADE_LINK} className={`nav-handmade ${path === HANDMADE_LINK ? 'on' : ''}`} aria-current={path === HANDMADE_LINK ? 'page' : undefined}>
                <span aria-hidden="true">✦</span> {HANDMADE_LABEL}
              </Link>
            )}
            {items.map((item, i) => (
              <div
                key={`${item.label}-${i}`}
                className={`nav-item ${shut === item.label ? 'shut' : ''}`}
                onClick={choose(item.label)}
                onMouseLeave={() => setShut('')}
                onKeyDown={(e) => e.key === 'Tab' && setShut('')}
              >
                <Link href={item.href} className={`nav-link ${item.sale ? 'sale' : ''}`}>
                  {item.label} {item.groups.length > 0 && <ChevronIcon size={12} />}
                </Link>
                {item.groups.length > 0 && <div className="panel">
                  {item.groups.map((g) => (
                    <div key={`${g.title}-${g.href}`} className="panel-group">
                      <h4><Link href={g.href}>{g.title}</Link></h4>
                      <Link href={g.href} className="all">Shop all {g.title.replace(/^(Shop|For) /i, '').toLowerCase()}</Link>
                      {g.links.map(([label, href], j) => <Link key={`${label}-${j}`} href={href}>{label}</Link>)}
                    </div>
                  ))}
                </div>}
              </div>
            ))}
          </nav>
          <div className="icons">
            <button className="icon-btn" onClick={() => setPanel('search')} aria-label="Search"><SearchIcon /></button>
            <Link className="icon-btn" href={account} aria-label={user ? 'My account' : 'Login'}><UserIcon /></Link>
            <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Cart"><BagIcon />{badge}</button>
          </div>
        </div>
      </header>

      <div className="mobile-top">
        <Logo />
        {handmade && <Link href={HANDMADE_LINK} className="nav-handmade mobile"><span aria-hidden="true">✦</span> {HANDMADE_LABEL}</Link>}
      </div>

      <div className="bnav">
        <button onClick={() => setPanel('search')} aria-label="Search"><SearchIcon size={22} /></button>
        <button onClick={() => setOpen(true)} aria-label="Cart"><BagIcon size={22} />{badge}</button>
        <button onClick={() => setPanel('menu')} aria-label="Menu"><MenuIcon size={22} /></button>
      </div>

      {panel === 'menu' && (
        <div className="overlay">
          <div className="scrim" onClick={() => setPanel('')} />
          <div className="sheet">
            <div className="sheet-head">
              <Logo />
              <button className="icon-btn" onClick={() => setPanel('')} aria-label="Close menu"><CloseIcon /></button>
            </div>
            <div className="sheet-body" onClick={(e) => e.target.closest('a') && setPanel('')}>
              {handmade && (
                <Link href={HANDMADE_LINK} className="menu-handmade">
                  <span>✦ {HANDMADE_LABEL}</span>
                  <small>Our signature collection →</small>
                </Link>
              )}
              {items.map((item, i) => (item.groups.length === 0 ? (
                <Link key={`${item.label}-${i}`} href={item.href} className="menu-plain">{item.label}</Link>
              ) : (
                <details key={`${item.label}-${i}`} className="menu-sec">
                  <summary>{item.label}</summary>
                  <div className="pb-4">
                    <Link href={item.href} className="block py-1.5 text-sm font-semibold text-brand-accent">Shop all {item.label.toLowerCase()}</Link>
                    {item.groups.map((g) => (
                      <div key={g.title} className="mt-3">
                        <p className="eyebrow">{g.title}</p>
                        {g.links.map(([label, href]) => <Link key={label} href={href} className="block py-1.5 text-sm">{label}</Link>)}
                      </div>
                    ))}
                  </div>
                </details>
              )))}
              <div className="mt-4 space-y-3 text-sm font-medium">
                <Link href={account} className="block">{user ? 'My account' : 'Login / Register'}</Link>
                <Link href="/stores" className="block">Store locator</Link>
                <Link href="/pages/faqs" className="block">FAQs</Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {panel === 'search' && (
        <div className="overlay overflow-y-auto bg-brand-ivory p-6">
          <div className="mx-auto max-w-xl pt-16">
            <button className="icon-btn absolute right-4 top-4" onClick={() => setPanel('')} aria-label="Close search"><CloseIcon /></button>
            <form onSubmit={(e) => { e.preventDefault(); go(q); }} className="flex items-center gap-3 border-b-2 border-brand-accent">
              <SearchIcon />
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…" className="w-full bg-transparent py-3 text-xl outline-none" />
            </form>
            <p className="eyebrow mt-8">Suggested</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {suggested.map((s) => <button key={s} onClick={() => go(s)} className="chip">{s}</button>)}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
