import Link from 'next/link';

// info: from pageInfo / pageOf. params: current search params, kept in every link.
// name: the page param, so two lists on one screen can page separately.
export default function Pagination({ info, path, params = {}, name = 'page', scroll = true }) {
  const { total, page, pages, perPage, skip } = info;
  if (pages <= 1) return null;

  const href = (n) => {
    const query = new URLSearchParams(Object.entries(params).filter(([k, v]) => v && ![name, 'error', 'saved'].includes(k)));
    if (n > 1) query.set(name, n);
    return query.size ? `${path}?${query}` : path;
  };
  // first, last and the pages around the current one; 0 marks a gap
  const numbers = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) numbers.push(n);
    else if (numbers.at(-1) !== 0) numbers.push(0);
  }
  const box = 'inline-flex h-9 min-w-9 items-center justify-center rounded-full border px-3';
  const step = (n, label) =>
    n >= 1 && n <= pages
      ? <Link href={href(n)} scroll={scroll} className={`${box} border-neutral-300 hover:border-brand`}>{label}</Link>
      : <span aria-disabled="true" className={`${box} border-neutral-200 text-neutral-300`}>{label}</span>;

  return (
    <nav aria-label="Pagination" className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-neutral-500">Showing {skip + 1}–{Math.min(skip + perPage, total)} of {total}</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {step(page - 1, 'Previous')}
        {numbers.map((n, i) =>
          n === 0 ? <span key={`gap-${i}`} className="px-1 text-neutral-400">…</span>
            : n === page ? <span key={n} aria-current="page" className={`${box} border-brand bg-brand text-brand-ivory`}>{n}</span>
              : <Link key={n} href={href(n)} scroll={scroll} className={`${box} border-neutral-300 hover:border-brand`}>{n}</Link>
        )}
        {step(page + 1, 'Next')}
      </div>
    </nav>
  );
}
