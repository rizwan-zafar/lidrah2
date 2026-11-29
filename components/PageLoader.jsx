'use client';
// Shows that something is happening while a page or a button action is waiting for the server:
// a gold line along the top, and after a longer wait a small "Loading" badge.
// Quick pages show nothing at all. It never blocks clicks.
import { useEffect, useRef, useState } from 'react';

const SHOW_AFTER = 150; // ms: faster than this needs no loader
const BADGE_AFTER = 900;
const GIVE_UP = 20000; // never spin for ever

// Next.js marks its page requests with "rsc" and button actions with "next-action".
// Background prefetching is left out, since nobody is waiting for it.
function isWaitedFor(input, init) {
  try {
    const headers = new Headers(init?.headers || input?.headers);
    if (headers.has('next-router-prefetch') || headers.has('next-router-segment-prefetch')) return false;
    return headers.has('rsc') || headers.has('next-action');
  } catch {
    return false;
  }
}

export default function PageLoader() {
  const [stage, setStage] = useState(''); // '', 'bar', 'badge' or 'done'
  const waiting = useRef(0);

  useEffect(() => {
    let timers = [];
    let visible = false;
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const reset = () => { clear(); waiting.current = 0; visible = false; setStage(''); };

    const start = () => {
      if (waiting.current++ > 0) return;
      clear();
      later(() => { visible = true; setStage('bar'); }, SHOW_AFTER);
      later(() => setStage('badge'), BADGE_AFTER);
      later(reset, GIVE_UP);
    };
    const finish = () => {
      if (waiting.current === 0 || --waiting.current > 0) return;
      clear();
      if (!visible) return setStage('');
      visible = false;
      setStage('done'); // the line runs to the end, then fades
      later(() => setStage(''), 450);
    };

    const original = window.fetch;
    const watched = function (input, init) {
      const request = original.call(this, input, init);
      if (isWaitedFor(input, init)) {
        start();
        request.then(finish, finish);
      }
      return request;
    };
    window.fetch = watched;

    // full page loads (after signing in, going to payment): the old page stays until the new one arrives
    let leavingByApp = true;
    const noteLink = (e) => {
      const href = e.target.closest?.('a')?.getAttribute('href') || '';
      leavingByApp = !/^(tel|mailto|sms|whatsapp):/i.test(href); // these open another app, the page stays
    };
    const unloading = () => { if (leavingByApp) start(); };
    document.addEventListener('click', noteLink, true);
    window.addEventListener('beforeunload', unloading);
    window.addEventListener('pageshow', reset); // coming back with the Back button

    return () => {
      clear();
      if (window.fetch === watched) window.fetch = original;
      document.removeEventListener('click', noteLink, true);
      window.removeEventListener('beforeunload', unloading);
      window.removeEventListener('pageshow', reset);
    };
  }, []);

  return (
    <div role="status" aria-live="polite">
      {stage && <div className={`loader-bar ${stage === 'done' ? 'done' : ''}`} aria-hidden="true" />}
      {stage === 'badge' && (
        <div className="loader-badge">
          <span className="loader-ring" aria-hidden="true" />
          Loading
        </div>
      )}
    </div>
  );
}
