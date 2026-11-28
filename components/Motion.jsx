'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

// Storefront blocks that glide in as they are scrolled to. Siblings follow one another.
const REVEAL = [
  '.sec-head', '.center', '.cats > *', '.scroller > *', '.pgrid > *', '.feature', '.legacy-media', '.legacy > div:last-child',
  '.benefit', '.ftr-grid > *', '.pdp section > .eyebrow', '.pdp section figure', 'main figure.rounded-2xl',
].join(',');
const STAGGER_MS = 110;

const allowed = () => 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// counts a number such as "68" up from zero, editing the existing text node so React keeps track of it
function countUp(el) {
  const node = el.firstChild;
  const target = parseInt(node?.nodeValue, 10);
  if (!target) return;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, (now - start) / 1600);
    node.nodeValue = String(Math.round(target * (1 - Math.pow(1 - t, 3))));
    if (t < 1) requestAnimationFrame(tick);
  };
  node.nodeValue = '0';
  requestAnimationFrame(tick);
}

export default function Motion() {
  const path = usePathname();

  // header condenses and a thread-coloured progress line follows the scroll
  useEffect(() => {
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = root.scrollHeight - window.innerHeight;
      root.style.setProperty('--progress', max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : '0');
      // two thresholds so the header does not flicker around a single point
      if (window.scrollY > 80) root.dataset.scrolled = '';
      else if (window.scrollY < 20) delete root.dataset.scrolled;
    };
    const onScroll = () => { frame ||= requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [path]);

  // reveal on scroll. Content is only ever hidden by this script, so it stays visible without it.
  useEffect(() => {
    if (!allowed()) return;
    const timers = new Set();
    const seen = new WeakSet();
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        observer.unobserve(target);
        if (target.matches('.stats')) return target.querySelectorAll('b').forEach(countUp);
        target.dataset.reveal = 'in';
        // hand the element back to its own hover transitions afterwards
        timers.add(setTimeout(() => (target.dataset.reveal = 'done'), 1100 + parseInt(target.style.getPropertyValue('--delay') || 0, 10)));
      }),
      // no inset margin: blocks at the very end of a page must still be able to appear
      { threshold: 0.01 }
    );
    // jumping to the end (End key, fast flicks) must never leave anything hidden
    const settle = () => {
      if (window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 4) return;
      document.querySelectorAll('[data-reveal="wait"]').forEach((el) => { observer.unobserve(el); el.dataset.reveal = 'done'; });
    };
    window.addEventListener('scroll', settle, { passive: true });

    const scan = () => {
      document.querySelectorAll(`${REVEAL}, .stats`).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        // what is already on screen stays put, so nothing flashes on load
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
          if (el.matches('.stats')) observer.observe(el);
          return;
        }
        if (!el.matches('.stats')) {
          const index = [...el.parentElement.children].indexOf(el);
          el.style.setProperty('--delay', `${(index % 4) * STAGGER_MS}ms`);
          el.dataset.reveal = 'wait';
        }
        observer.observe(el);
      });
    };
    scan();
    // filters, "load more" and page changes bring in new blocks
    let queued = 0;
    const changes = new MutationObserver(() => { queued ||= requestAnimationFrame(() => { queued = 0; scan(); }); });
    changes.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('scroll', settle);
      observer.disconnect();
      changes.disconnect();
      cancelAnimationFrame(queued);
      timers.forEach(clearTimeout);
      document.querySelectorAll('[data-reveal="wait"]').forEach((el) => delete el.dataset.reveal);
    };
  }, [path]);

  // product photos zoom towards the pointer (mouse only)
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const follow = (e) => {
      const frame = e.target.closest?.('.gal > div');
      if (!frame) return;
      const box = frame.getBoundingClientRect();
      frame.style.setProperty('--x', `${((e.clientX - box.left) / box.width) * 100}%`);
      frame.style.setProperty('--y', `${((e.clientY - box.top) / box.height) * 100}%`);
    };
    document.addEventListener('pointermove', follow, { passive: true });
    return () => document.removeEventListener('pointermove', follow);
  }, []);

  return <div className="scroll-thread" aria-hidden="true" />;
}
