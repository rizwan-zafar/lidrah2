'use client';
import Form from 'next/form';
import Link from 'next/link';

// Search box and dropdowns that filter a list through the page address (?q=…).
// selects: [{ name, label, options: [[value, text]] }] — the empty value means "all".
// keep: params belonging to another filter bar on the same page, carried across.
export default function AdminFilters({ action, values, search, selects = [], dates = [], keep = {} }) {
  const own = [search?.name, ...selects.map((f) => f.name), ...dates.map((f) => f.name)].filter(Boolean);
  const kept = Object.entries(keep).filter(([, v]) => v);
  const active = own.some((k) => values[k]);
  const clear = kept.length ? `${action}?${new URLSearchParams(kept)}` : action;

  return (
    // the key resets every field when the address changes, for example after "Clear"
    <Form key={own.map((k) => values[k] || '').join('|')} action={action} scroll={false} role="search" className="afilters mt-4 flex flex-wrap items-end gap-2">
      {kept.map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {search && (
        <input type="search" name={search.name} defaultValue={values[search.name] || ''} placeholder={search.placeholder} aria-label={search.placeholder} className="input !w-full sm:!w-72" />
      )}
      {selects.map((f) => (
        <select key={f.name} name={f.name} aria-label={f.label} defaultValue={values[f.name] || ''} onChange={(e) => e.target.form.requestSubmit()} className="input !w-auto max-w-full">
          <option value="">{f.label}</option>
          {f.options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
        </select>
      ))}
      {dates.map((f) => (
        <label key={f.name} className="text-xs text-neutral-500">
          {f.label}
          <input type="date" name={f.name} defaultValue={values[f.name] || ''} className="input mt-1 !w-auto" />
        </label>
      ))}
      <button className="btn !py-2.5">Search</button>
      {active && <Link href={clear} scroll={false} className="px-2 py-2.5 text-sm text-brand-accent underline">Clear</Link>}
    </Form>
  );
}
