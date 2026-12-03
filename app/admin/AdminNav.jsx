'use client';
// The admin panel's navigation: a fixed sidebar on wide screens, and a top bar with a slide-in menu on phones.
// Pages are grouped by what the shop owner is trying to do.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import LogoutButton from '@/components/LogoutButton';
import { CloseIcon, MenuIcon } from '@/components/Icons';

const icon = (d) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const GROUPS = [
  { title: '', links: [['Dashboard', '/admin', 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z']] },
  {
    title: 'Sales',
    links: [
      ['Orders', '/admin/orders', 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2'],
      ['Customers', '/admin/customers', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6'],
      ['Affiliates', '/admin/affiliates', 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.6-5.7l-1.7 1.7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.6 5.7l1.7-1.7'],
      ['Subscribers', '/admin/subscribers', 'M3 6h18v12H3zM3 7l9 7 9-7'],
    ],
  },
  {
    title: 'Catalogue',
    links: [
      ['Products', '/admin/products', 'M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10'],
      ['Categories & Collections', '/admin/categories', 'M4 6h16M4 12h16M4 18h10'],
    ],
  },
  {
    title: 'Website',
    links: [
      ['Menu', '/admin/menu', 'M4 7h16M4 12h10M4 17h16'],
      ['Banners', '/admin/banners', 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6'],
      ['Blog', '/admin/blog', 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4'],
      ['Pages', '/admin/pages', 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7'],
      ['Stores', '/admin/stores', 'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
      ['Social media', '/admin/social', 'M7 14a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM17 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM17 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9.200 10.300l5.600-3.600M9.200 12.700l5.600 4.600'],
    ],
  },
];

const isOn = (path, href) => (href === '/admin' ? path === href : path === href || path.startsWith(`${href}/`));

function Panel({ path, name }) {
  return (
    <div className="flex h-full flex-col">
      <nav aria-label="Admin" className="flex-1 space-y-4 overflow-y-auto px-3 py-3">
        {GROUPS.map((g) => (
          <div key={g.title || 'home'}>
            {g.title && <p className="admin-group">{g.title}</p>}
            <ul className="space-y-0.5">
              {g.links.map(([label, href, d]) => (
                <li key={href}>
                  <Link href={href} className="admin-link" aria-current={isOn(path, href) ? 'page' : undefined}>{icon(d)}<span>{label}</span></Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-2 border-t border-white/10 px-4 py-3">
        <Link href="/" className="admin-link !px-0">{icon('M14 4h6v6M20 4l-9 9M18 14v6H4V6h6')}<span>View store</span></Link>
        <p className="truncate text-xs text-white/50">Signed in as {name}</p>
        <LogoutButton className="w-full rounded-full border border-white/25 px-4 py-2 text-sm text-white/85 transition hover:bg-white/10" />
      </div>
    </div>
  );
}

export default function AdminNav({ name }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const title = GROUPS.flatMap((g) => g.links).find(([, href]) => isOn(path, href))?.[0] || 'Admin';

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener('keydown', esc);
    };
  }, [open]);

  const brand = <p className="font-display text-2xl font-semibold tracking-wide">Lidrah <span className="text-sm font-normal text-brand-sand">Admin</span></p>;

  return (
    <>
      <aside className="admin-side hidden lg:flex">
        <div className="px-6 pb-1 pt-4">{brand}</div>
        <div className="min-h-0 flex-1"><Panel path={path} name={name} /></div>
      </aside>

      <header className="admin-top lg:hidden">
        <button type="button" className="-ml-2 grid h-10 w-10 place-items-center rounded-full" onClick={() => setOpen(true)} aria-label="Open admin menu" aria-expanded={open}><MenuIcon size={22} /></button>
        <p className="min-w-0 flex-1 truncate font-semibold">{title}</p>
        <Link href="/" className="text-sm text-brand-sand">View store</Link>
      </header>

      {open && (
        <div className="overlay lg:hidden">
          <div className="scrim" onClick={() => setOpen(false)} />
          <div className="admin-drawer" role="dialog" aria-modal="true" aria-label="Admin menu">
            <div className="flex items-center justify-between px-5 py-4">
              {brand}
              <button type="button" autoFocus className="grid h-10 w-10 place-items-center rounded-full" onClick={() => setOpen(false)} aria-label="Close admin menu"><CloseIcon /></button>
            </div>
            {/* tapping the page you are already on closes the menu too */}
            <div className="min-h-0 flex-1" onClick={(e) => e.target.closest('a') && setOpen(false)}><Panel path={path} name={name} /></div>
          </div>
        </div>
      )}
    </>
  );
}
