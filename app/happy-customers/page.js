import { prisma } from '@/lib/prisma';

export const metadata = { title: 'Happy Customers' };

export default async function HappyCustomers() {
  const reviews = await prisma.testimonial.findMany({ orderBy: { id: 'desc' } });
  return (
    <div className="wrap sec">
      <h1 className="h2">Happy customers</h1>
      <span className="rule" />
      {reviews.length === 0 && <p className="mt-8 text-sm text-brand/60">No reviews yet.</p>}
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {reviews.map((r) => (
          <figure key={r.id} className="rounded-2xl bg-brand-soft p-6">
            <blockquote className="text-sm leading-6">“{r.quote}”</blockquote>
            <figcaption className="mt-3 text-xs font-semibold">{r.name}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
