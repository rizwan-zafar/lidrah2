'use client';
// A horizontal row of cards: swipe on phones, drag or use the arrows with a mouse, arrow keys with a keyboard.
// A thin line shows how far along the row you are, instead of a scrollbar.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronIcon } from './Icons';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function Slider({ children, label }) {
  const track = useRef(null);
  const drag = useRef({ down: false, moved: false, x: 0, from: 0 });
  const [view, setView] = useState({ start: true, end: false, size: 1, at: 0, scrolls: false });
  const [dragging, setDragging] = useState(false);

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const room = el.scrollWidth - el.clientWidth;
    setView({
      scrolls: room > 2,
      start: el.scrollLeft <= 2,
      end: el.scrollLeft >= room - 2,
      size: Math.min(1, el.clientWidth / el.scrollWidth),
      at: room > 0 ? el.scrollLeft / el.scrollWidth : 0,
    });
  }, []);

  useEffect(() => {
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(track.current);
    return () => watch.disconnect();
  }, [measure, children]);

  // one press moves by the cards that are fully in view
  const step = (way) => track.current.scrollBy({ left: way * track.current.clientWidth * 0.85, behavior: calm() ? 'auto' : 'smooth' });

  // mouse dragging (touch screens already swipe by themselves)
  const down = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { down: true, moved: false, x: e.clientX, from: track.current.scrollLeft };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d.down) return;
    const by = e.clientX - d.x;
    if (!d.moved && Math.abs(by) < 6) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      track.current.setPointerCapture(e.pointerId);
    }
    track.current.scrollLeft = d.from - by;
  };
  const up = () => {
    drag.current.down = false;
    setDragging(false);
  };
  // letting go after a drag must not open the card under the mouse
  const click = (e) => {
    if (!drag.current.moved) return;
    e.preventDefault();
    e.stopPropagation();
    drag.current.moved = false;
  };

  const arrow = (way, disabled) => (
    <button type="button" className={`slider-arrow ${way < 0 ? 'prev' : 'next'}`} onClick={() => step(way)} disabled={disabled} aria-label={way < 0 ? 'Previous products' : 'Next products'}>
      <ChevronIcon size={18} className={way < 0 ? 'rotate-90' : '-rotate-90'} />
    </button>
  );

  return (
    <div className="slider" role="region" aria-label={label}>
      <div className="slider-stage">
        <div
          ref={track}
          className={`slider-track ${dragging ? 'dragging' : ''}`}
          tabIndex={0}
          onScroll={measure}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onPointerLeave={up}
          onClickCapture={click}
          onDragStart={(e) => e.preventDefault()}
        >
          {children}
        </div>
        {view.scrolls && arrow(-1, view.start)}
        {view.scrolls && arrow(1, view.end)}
      </div>
      {view.scrolls && (
        <div className="slider-line" aria-hidden="true">
          <span style={{ width: `${view.size * 100}%`, left: `${view.at * 100}%` }} />
        </div>
      )}
    </div>
  );
}
