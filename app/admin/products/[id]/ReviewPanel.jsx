// Ratings and reviews of one product, on its admin page.
import Stars from '@/components/Stars';
import ConfirmButton from '@/components/ConfirmButton';
import { SOURCES } from '@/lib/reviews';
import { addReview, changeReview } from './review-actions';

export default function ReviewPanel({ productId, data, error, done }) {
  const { ready, reviews, count, average } = data;
  return (
    <section id="reviews" className="admin-card mt-8 scroll-mt-20">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl">Ratings & reviews</h2>
        {count > 0 && <p className="flex items-center gap-2 text-sm"><Stars value={average} /> <b>{average}</b> from {count}</p>}
      </div>
      <p className="mt-1 text-sm leading-6 text-neutral-500">
        Add feedback that customers have really given, for example on WhatsApp or Etsy. Customers see where each review came from, and all colours of this product share them.
        Inventing reviews misleads buyers and is against the law in many countries.
      </p>
      {!ready && (
        <p role="alert" className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <b>One database step is missing.</b> Run <code>prisma/migrations/9_product_reviews/migration.sql</code> on this database, then reload this page.
        </p>
      )}
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {done && !error && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">Review {done}.</p>}

      {reviews.length > 0 && (
        <ul className="mt-4 divide-y divide-neutral-100">
          {reviews.map((r) => (
            <li key={r.id} className={`py-3 text-sm ${r.isVisible ? '' : 'opacity-55'}`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Stars value={r.rating} />
                <b>{r.name}</b>
                <span className="text-xs text-neutral-500">
                  {r.createdAt.toLocaleDateString('en-GB')} · {SOURCES[r.source] || r.source}{r.product.color && ` · ${r.product.color}`}{!r.isVisible && ' · Hidden'}
                </span>
              </div>
              <p className="mt-1 whitespace-pre-line break-words leading-6">{r.comment}</p>
              <div className="mt-1 flex gap-4">
                <form action={changeReview}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="productId" value={productId} />
                  <input type="hidden" name="what" value={r.isVisible ? 'hide' : 'show'} />
                  <button className="text-brand-accent underline">{r.isVisible ? 'Hide' : 'Show'}</button>
                </form>
                <form action={changeReview}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="productId" value={productId} />
                  <input type="hidden" name="what" value="delete" />
                  <ConfirmButton message={`Delete the review by ${r.name} for good?`}>Delete</ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <details className="mt-4" open={!!error}>
        <summary className="btn-outline cursor-pointer list-none">+ Add review</summary>
        <form action={addReview} className="mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2">
          <input type="hidden" name="productId" value={productId} />
          <div><label className="label" htmlFor="r-name">Customer name</label><input id="r-name" name="name" required maxLength={80} placeholder="e.g. Ayesha K." className="input" /></div>
          <div>
            <label className="label" htmlFor="r-rating">Rating</label>
            <select id="r-rating" name="rating" required defaultValue="" className="input">
              <option value="" disabled>Choose stars</option>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="r-source">Where it came from</label>
            <select id="r-source" name="source" required defaultValue="" className="input">
              <option value="" disabled>Choose</option>
              {Object.entries(SOURCES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div><label className="label" htmlFor="r-date">Date (optional)</label><input id="r-date" type="date" name="date" className="input" /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="r-comment">Review, in the customer’s words</label><textarea id="r-comment" name="comment" required rows={3} maxLength={1000} className="input" /></div>
          <label className="flex items-start gap-2 text-sm sm:col-span-2"><input type="checkbox" name="genuine" required className="mt-1" /> A customer really gave this rating and review.</label>
          <div className="sm:col-span-2"><button className="btn" disabled={!ready}>Save review</button></div>
        </form>
      </details>
    </section>
  );
}
