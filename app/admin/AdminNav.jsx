'use client';
// The admin menu: a sidebar list on wide screens, one swipeable row of buttons on phones.
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AdminNav({ links }) {
  const path = usePathname();
  const list = useRef(null);

  // keeps the current section in view in the phone row
  useEffect(() => {
    const row = list.current;
    const on = row?.querySelector('[aria-current]');
    if (on) row.scrollLeft = on.parentElement.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  }, [path]);

  return (
    <nav aria-label="Admin">
      <ul ref={list} className="admin-nav">
        {links.map(([label, href]) => {
          const on = href === '/admin' ? path === href : path.startsWith(href);
          return <li key={href}><Link href={href} aria-current={on ? 'page' : undefined}>{label}</Link></li>;
        })}
      </ul>
    </nav>
  );
}
