// The reviews block on a product page.
import Stars from '@/components/Stars';
import { SOURCES } from '@/lib/reviews';

export default function Reviews({ data }) {
  const { reviews, count, average } = data;
  if (!count) return null;
  return (
    <section id="reviews" className="scroll-mt-28 pt-12">
      <p className="eyebrow">Ratings & reviews</p>
      <h2 className="mt-1 text-[32px] font-semibold">For this product</h2>
      <span className="rule" />
      <p className="mt-4 flex flex-wrap items-center gap-3">
        <b className="text-3xl">{average}</b>
        <Stars value={average} size={22} />
        <span className="text-sm text-brand/60">{count} review{count > 1 ? 's' : ''}</span>
      </p>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {reviews.map((r) => (
          <figure key={r.id} className="rounded-2xl bg-brand-soft p-5">
            <Stars value={r.rating} />
            <blockquote className="mt-2 whitespace-pre-line break-words text-sm leading-6">{r.comment}</blockquote>
            <figcaption className="mt-3 text-xs">
              <b className="font-semibold">{r.name}</b>
              <span className="block text-brand/55">Shared with us via {SOURCES[r.source] || r.source} · {r.createdAt.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
