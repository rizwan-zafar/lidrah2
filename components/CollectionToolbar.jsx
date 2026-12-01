'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { FilterIcon, CloseIcon } from './Icons';

const SORTS = [
  ['featured', 'Featured'], ['best', 'Best selling'], ['az', 'Alphabetically, A-Z'], ['za', 'Alphabetically, Z-A'],
  ['price-asc', 'Price, low to high'], ['price-desc', 'Price, high to low'], ['oldest', 'Date, old to new'], ['newest', 'Date, new to old'],
];
const FACET_KEYS = ['gender', 'size', 'color', 'type', 'min', 'max'];

export default function CollectionToolbar({ count, facets, priceUnit }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({});

  // while the panel is open: Escape closes it and the page behind stays still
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

  const push = (next) => {
    next.delete('show');
    const s = next.toString();
    router.push(`${path}${s ? '?' + s : ''}`, { scroll: false });
  };
  const openDrawer = () => {
    setDraft(Object.fromEntries(FACET_KEYS.map((k) => [k, params.get(k) || ''])));
    setOpen(true);
  };
  const list = (k) => (draft[k] ? draft[k].split(',') : []);
  const toggle = (k, v) => {
    const cur = list(k);
    setDraft({ ...draft, [k]: (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(',') });
  };
  const apply = (values) => {
    const next = new URLSearchParams(params);
    FACET_KEYS.forEach((k) => (values[k] ? next.set(k, values[k]) : next.delete(k)));
    setOpen(false);
    push(next);
  };
  const active = FACET_KEYS.filter((k) => params.get(k)).length;

  return (
    <div className="cbar">
      <div className="wrap cbar-in">
        <p className="text-brand/70"><b className="font-semibold text-brand">{count}</b> styles</p>
        <div className="flex items-center gap-2">
          <button className={`chip ${active ? 'on' : ''}`} onClick={openDrawer}>
            <FilterIcon size={15} /> Filters{active > 0 && ` (${active})`}
          </button>
          <select
            className="chip max-w-[170px]"
            aria-label="Sort by"
            value={params.get('sort') || 'featured'}
            onChange={(e) => { const next = new URLSearchParams(params); next.set('sort', e.target.value); push(next); }}
          >
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      </div>

      {/* drawn on the page body: the blurred toolbar would otherwise trap the panel inside its own thin strip */}
      {open && createPortal(
        <div className="overlay">
          <div className="scrim" onClick={() => setOpen(false)} />
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Filters">
            <div className="sheet-head">
              Filters
              <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close filters"><CloseIcon /></button>
            </div>
            <div className="sheet-body">
              {facets.map((f) => f.options.length > 0 && (
                <fieldset key={f.key} className="border-b py-4">
                  <legend className="eyebrow float-left mb-3 w-full">{f.title}</legend>
                  <div className="clear-both flex flex-wrap gap-2">
                    {f.options.map((o) => (
                      <button key={o.value} className={`chip ${list(f.key).includes(o.value) ? 'on' : ''}`} aria-pressed={list(f.key).includes(o.value)} onClick={() => toggle(f.key, o.value)}>
                        {o.label}{o.count != null && <span className="text-[10px] opacity-60">{o.count}</span>}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
              <div className="py-4">
                <p className="eyebrow mb-3">Price ({priceUnit})</p>
                <div className="flex items-center gap-2">
                  <input type="number" min="0" className="input" placeholder="Min" value={draft.min} onChange={(e) => setDraft({ ...draft, min: e.target.value })} />
                  –
                  <input type="number" min="0" className="input" placeholder="Max" value={draft.max} onChange={(e) => setDraft({ ...draft, max: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="sheet-foot">
              <button className="btn-outline flex-1" onClick={() => apply({})}>Clear all</button>
              <button className="btn flex-1" onClick={() => apply(draft)}>Apply filters</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
