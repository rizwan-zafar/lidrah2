'use client';
// Reloads an open page when the visitor moves between the Pakistan and Worldwide markets,
// for example by switching a VPN on or off. Without this the old prices and menu would stay on screen.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const EVERY = 15 * 1000; // while the tab is visible
const RELOAD_GAP = 30 * 1000; // never reload in a tight loop if the address keeps changing
const KEY = 'lidrah_market_reload';

export default function MarketWatch({ home }) {
  const path = usePathname();

  useEffect(() => {
    let stopped = false;
    let busy = false;

    const check = async () => {
      if (busy || document.visibilityState !== 'visible') return;
      busy = true;
      try {
        const res = await fetch('/api/market', { cache: 'no-store' });
        const data = res.ok ? await res.json() : null;
        if (stopped || typeof data?.home !== 'boolean' || data.home === home) return;
        let last = 0;
        try {
          last = Number(sessionStorage.getItem(KEY)) || 0;
        } catch {}
        if (Date.now() - last < RELOAD_GAP) return;
        try {
          sessionStorage.setItem(KEY, String(Date.now()));
        } catch {}
        window.location.reload();
      } catch {
        // offline while the connection is switching: the next check tries again
      } finally {
        busy = false;
      }
    };

    check();
    const timer = setInterval(check, EVERY);
    // returning to the tab, reconnecting, or coming back with the Back button
    const events = [[window, 'focus'], [window, 'online'], [window, 'pageshow'], [document, 'visibilitychange']];
    events.forEach(([target, name]) => target.addEventListener(name, check));
    return () => {
      stopped = true;
      clearInterval(timer);
      events.forEach(([target, name]) => target.removeEventListener(name, check));
    };
  }, [home, path]);

  return null;
}
