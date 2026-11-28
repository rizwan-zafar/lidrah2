'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

// sets the last word of a headline in italics
const lead = (title) => {
  const words = title.trim().split(' ');
  const last = words.pop();
  return <>{words.join(' ')} <em>{last}</em></>;
};

export default function HeroSlider({ slides }) {
  const track = useRef(null);
  const [at, setAt] = useState(0);

  const show = (i) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' });

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => show((at + 1) % slides.length), 6000);
    return () => clearTimeout(t);
  }, [at, slides.length]);

  if (!slides.length) return null;
  return (
    <section className="hero">
      <div ref={track} className="hero-track" onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {slides.map((b, i) => {
          const photo = b.image && b.image !== '/placeholder.svg';
          return (
            <div key={b.id} className={`slide ${photo ? '' : `slide-art ${i % 2 ? 'alt' : ''}`} ${i === at ? 'on' : ''}`}>
              {photo && <><img src={b.image} alt="" className="slide-img" /><span className="slide-shade" /></>}
              {!photo && (
                <svg className="slide-thread" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength="1" d="M-20 150C180 40 330 40 500 112s300 96 470 20 190-96 260-92" />
                </svg>
              )}
              <div className="slide-copy">
                <h2>{lead(b.title)}</h2>
                {b.subtitle && <p>{b.subtitle}</p>}
                <div className="slide-actions">
                  <Link href={b.link || '/collections/all'} className="pill pill-white">Shop now →</Link>
                  <Link href="/collections/new-arrivals" className="pill pill-line">New arrivals</Link>
                </div>
              </div>
              {!photo && b.art && <div className="slide-figure"><img src={b.art} alt="" /></div>}
            </div>
          );
        })}
      </div>
      {slides.length > 1 && (
        <div className="dots">
          {slides.map((b, i) => <button key={b.id} className={i === at ? 'on' : ''} onClick={() => show(i)} aria-label={`Slide ${i + 1}`} />)}
        </div>
      )}
    </section>
  );
}
