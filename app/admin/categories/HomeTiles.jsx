'use client';
// Choose and order the "Shop by category" tiles of the home page.
import { useState } from 'react';
import { saveTiles } from './tile-actions';
import { MAX_TILES } from './tile-limit';

export default function HomeTiles({ options, start, ready }) {
  const [chosen, setChosen] = useState(() => start.filter((ref) => options.some((o) => o.ref === ref)));
  const find = (ref) => options.find((o) => o.ref === ref);
  const left = options.filter((o) => !chosen.includes(o.ref));
  const move = (i, step) => setChosen((list) => {
    const copy = [...list];
    [copy[i], copy[i + step]] = [copy[i + step], copy[i]];
    return copy;
  });
  const arrow = 'grid h-9 w-9 place-items-center rounded-full border border-neutral-300 disabled:opacity-30';

  return (
    <form action={saveTiles} className="mt-4 space-y-3">
      {chosen.map((ref) => <input key={ref} type="hidden" name="tile" value={ref} />)}
      {chosen.length === 0 && <p className="rounded-xl bg-brand-soft p-3 text-sm">No tiles chosen. The “Shop by category” section is hidden on the home page.</p>}
      <ol className="space-y-2">
        {chosen.map((ref, i) => (
          <li key={ref} className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 p-2.5 text-sm">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-soft text-xs font-semibold">{i + 1}</span>
            <span className="min-w-0 flex-1"><b>{find(ref).name}</b> <span className="text-xs text-neutral-500">{find(ref).kind}{find(ref).note}</span></span>
            <button type="button" className={arrow} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${find(ref).name} up`}>↑</button>
            <button type="button" className={arrow} disabled={i === chosen.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${find(ref).name} down`}>↓</button>
            <button type="button" className="text-red-600 underline" onClick={() => setChosen((list) => list.filter((r) => r !== ref))}>Remove</button>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-3">
        <select className="input !w-auto max-w-full" aria-label="Add a tile" value="" disabled={chosen.length >= MAX_TILES || !left.length} onChange={(e) => e.target.value && setChosen((list) => [...list, e.target.value])}>
          <option value="">+ Add a category or collection…</option>
          {left.map((o) => <option key={o.ref} value={o.ref}>{o.name} ({o.kind}){o.note}</option>)}
        </select>
        <button className="btn !py-2.5" disabled={!ready}>Save home page tiles</button>
        <span className="text-xs text-neutral-500">{chosen.length} of {MAX_TILES}</span>
      </div>
    </form>
  );
}
