'use client';
// "Size chart" on a product page: a side panel with the table and a CM / IN switch.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { CloseIcon } from './Icons';
import SizeTable from './SizeTable';

export default function SizeChartButton({ charts, productName, system = 'US' }) {
  const [open, setOpen] = useState(false);
  const [unit, setUnit] = useState('cm');

  useEffect(() => {
    if (!open) return;
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  return (
    <>
      <button type="button" className="text-xs font-medium text-brand-accent hover:underline" onClick={() => setOpen(true)}>Size chart</button>
      {open && createPortal(
        <div className="overlay">
          <div className="scrim" onClick={() => setOpen(false)} />
          <div className="sheet !w-[94%] !max-w-[560px]" role="dialog" aria-modal="true" aria-label="Size chart">
            <div className="sheet-head">
              {productName}
              <button autoFocus className="icon-btn" onClick={() => setOpen(false)} aria-label="Close size chart"><CloseIcon /></button>
            </div>
            <div className="sheet-body">
              <div className="my-4 inline-flex rounded-full border border-neutral-300 bg-white p-1" role="group" aria-label="Unit">
                {[['cm', 'CM'], ['in', 'IN']].map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={unit === value} onClick={() => setUnit(value)} className={`rounded-full px-4 py-1.5 text-xs font-semibold ${unit === value ? 'bg-brand text-brand-ivory' : ''}`}>{label}</button>
                ))}
              </div>
              <p className="mb-3 text-xs leading-5 text-brand/70">The shaded column ({system === 'EU' ? 'Euro' : 'US'} size) is the number on this product’s size buttons. Compare it with the other columns.</p>
              {charts.map((c) => (
                <section key={c.title} className="mb-5">
                  {charts.length > 1 && <h3 className="mb-2 text-lg">{c.title}</h3>}
                  <SizeTable rows={c.rows} units={[unit]} mark={system} />
                </section>
              ))}
              <p className="text-xs leading-5 text-brand/60">
                Measurements are approximate. Between sizes? Choose the larger one. <Link href="/pages/shoe-size-guide" className="text-brand-accent underline">How to measure your foot</Link>
              </p>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
