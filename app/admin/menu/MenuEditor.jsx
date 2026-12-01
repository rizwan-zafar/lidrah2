'use client';
import { useActionState, useState } from 'react';
import { saveMenu } from './actions';
import { LIMITS } from '@/lib/menu';

// every row needs a steady id while it is being moved around
let counter = 0;
const withIds = (menu) =>
  menu.map((item) => ({
    ...item,
    id: ++counter,
    groups: item.groups.map((g) => ({ ...g, id: ++counter, links: g.links.map(([label, href]) => ({ id: ++counter, label, href })) })),
  }));
const plain = (menu) =>
  menu.map(({ label, href, sale, hidden, groups }) => ({
    label, href, sale: !!sale, hidden: !!hidden,
    groups: groups.map((g) => ({ title: g.title, href: g.href, links: g.links.map((l) => [l.label, l.href]) })),
  }));

const change = (list, id, patch) => list.map((x) => (x.id === id ? { ...x, ...patch } : x));
const without = (list, id) => list.filter((x) => x.id !== id);
const move = (list, id, step) => {
  const from = list.findIndex((x) => x.id === id);
  const to = from + step;
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  [copy[from], copy[to]] = [copy[to], copy[from]];
  return copy;
};

function Arrows({ index, count, onMove, what }) {
  const cls = 'grid h-8 w-8 place-items-center rounded-full border border-neutral-300 text-sm disabled:opacity-30';
  return (
    <span className="flex gap-1">
      <button type="button" className={cls} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${what} up`}>↑</button>
      <button type="button" className={cls} disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${what} down`}>↓</button>
    </span>
  );
}

// a name box and a link box side by side
function Pair({ name, href, onName, onHref, what }) {
  return (
    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_1.6fr]">
      <input className="input" aria-label={`${what} name`} placeholder="Name" maxLength={LIMITS.label} value={name} onChange={(e) => onName(e.target.value)} />
      <input className="input" aria-label={`${what} link`} placeholder="/collections/…" list="menu-pages" maxLength={LIMITS.href} value={href} onChange={(e) => onHref(e.target.value)} />
    </div>
  );
}

export default function MenuEditor({ start, pages, ready }) {
  const [menu, setMenu] = useState(() => withIds(start));
  const [open, setOpen] = useState(null);
  const [state, action, pending] = useActionState(saveMenu, {});

  const editItem = (id, patch) => setMenu((m) => change(m, id, patch));
  const editGroups = (item, groups) => editItem(item.id, { groups });
  const editGroup = (item, id, patch) => editGroups(item, change(item.groups, id, patch));
  const add = () => {
    const id = ++counter;
    setMenu((m) => [...m, { id, label: 'New item', href: '/collections/all', sale: false, hidden: false, groups: [] }]);
    setOpen(id);
  };

  return (
    <form action={action} className="mt-6 space-y-3">
      <input type="hidden" name="menu" value={JSON.stringify(plain(menu))} />
      <datalist id="menu-pages">{pages.map(([href, label]) => <option key={href} value={href}>{label}</option>)}</datalist>

      {menu.map((item, i) => (
        <div key={item.id} className="rounded-2xl border border-neutral-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Arrows index={i} count={menu.length} what={item.label} onMove={(step) => setMenu((m) => move(m, item.id, step))} />
            <b className={`min-w-0 flex-1 truncate ${item.hidden ? 'text-neutral-400 line-through' : ''}`}>{item.label || 'No name'}</b>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={!item.hidden} onChange={(e) => editItem(item.id, { hidden: !e.target.checked })} /> Show
            </label>
            <button type="button" className="text-sm text-brand-accent underline" aria-expanded={open === item.id} onClick={() => setOpen(open === item.id ? null : item.id)}>
              {open === item.id ? 'Close' : 'Edit'}
            </button>
          </div>

          {open === item.id && (
            <div className="mt-4 space-y-4 border-t pt-4">
              <Pair what="Menu item" name={item.label} href={item.href} onName={(label) => editItem(item.id, { label })} onHref={(href) => editItem(item.id, { href })} />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!item.sale} onChange={(e) => editItem(item.id, { sale: e.target.checked })} /> Highlight in a dark button (used for sales)
              </label>

              {item.groups.map((g, gi) => (
                <fieldset key={g.id} className="space-y-2 rounded-xl border border-neutral-200 p-3">
                  <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">Column {gi + 1}</legend>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Arrows index={gi} count={item.groups.length} what="column" onMove={(step) => editGroups(item, move(item.groups, g.id, step))} />
                    <button type="button" className="text-sm text-red-600 underline" onClick={() => editGroups(item, without(item.groups, g.id))}>Remove column</button>
                  </div>
                  <Pair what="Column heading" name={g.title} href={g.href} onName={(title) => editGroup(item, g.id, { title })} onHref={(href) => editGroup(item, g.id, { href })} />
                  <ul className="space-y-2 border-l-2 border-neutral-100 pl-3">
                    {g.links.map((l, li) => (
                      <li key={l.id} className="flex flex-wrap items-center gap-2">
                        <Pair what="Link" name={l.label} href={l.href} onName={(label) => editGroup(item, g.id, { links: change(g.links, l.id, { label }) })} onHref={(href) => editGroup(item, g.id, { links: change(g.links, l.id, { href }) })} />
                        <Arrows index={li} count={g.links.length} what={l.label || 'link'} onMove={(step) => editGroup(item, g.id, { links: move(g.links, l.id, step) })} />
                        <button type="button" className="text-sm text-red-600 underline" onClick={() => editGroup(item, g.id, { links: without(g.links, l.id) })}>Remove</button>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="text-sm text-brand-accent underline" disabled={g.links.length >= LIMITS.links} onClick={() => editGroup(item, g.id, { links: [...g.links, { id: ++counter, label: '', href: '' }] })}>+ Add link</button>
                </fieldset>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button type="button" className="btn-outline !px-4 !py-2" disabled={item.groups.length >= LIMITS.groups} onClick={() => editGroups(item, [...item.groups, { id: ++counter, title: item.label, href: item.href, links: [] }])}>+ Add column</button>
                <button type="button" className="text-sm text-red-600 underline" onClick={() => window.confirm(`Remove “${item.label}” from the menu?`) && setMenu((m) => without(m, item.id))}>Delete this menu item</button>
              </div>
            </div>
          )}
        </div>
      ))}

      <button type="button" className="btn-outline" disabled={menu.length >= LIMITS.items} onClick={add}>+ Add menu item</button>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-3 shadow-lg">
        <button className="btn" disabled={!ready || pending}>{pending ? 'Saving…' : 'Save menu'}</button>
        {state?.error ? <p role="alert" className="text-sm text-red-700">{state.error}</p> : <p className="text-sm text-neutral-500">Changes appear on the website after saving.</p>}
      </div>
    </form>
  );
}
