// The size guide is built from lib/sizes.js, so it always matches the chart on product pages.
import Link from 'next/link';
import SizeTable from '@/components/SizeTable';
import { SIZE_CHARTS } from '@/lib/sizes';
import { PHONE_DISPLAY, WHATSAPP_URL } from '@/lib/contact';

export const metadata = { title: 'Shoe Size Guide' };

export default function SizeGuide() {
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="text-4xl">Shoe Size Guide</h1>
      <p className="mt-3 text-sm leading-6 text-neutral-600">Our sizes are <b>US sizes</b>. If you usually buy UK or Euro sizes, find yours in the chart and choose the US size on the same row.</p>
      {Object.values(SIZE_CHARTS).map((c) => (
        <section key={c.title} className="mt-8">
          <h2 className="mb-3 text-2xl">{c.title}</h2>
          <SizeTable rows={c.rows} />
        </section>
      ))}

      <div className="prose-lite mt-10">
        <h3>How to measure your foot</h3>
        <ol className="mb-4 list-decimal space-y-1 pl-5 text-sm leading-7 text-neutral-700">
          <li>Put a sheet of paper on a flat floor, stand on it and trace around your foot.</li>
          <li>Measure from the back of the heel to the tip of your longest toe.</li>
          <li>Find that length in the chart above to get your size. Measure both feet and use the longer one.</li>
        </ol>
        <p>Between two sizes? Choose the larger one. All measurements are approximate.</p>
        <p>If the size is not right, you can exchange within 15 days. See our <Link href="/pages/return-exchange" className="underline">return and exchange policy</Link>.</p>
        <p>Need help, or buying for a child? <a href={WHATSAPP_URL} className="underline">Message us on WhatsApp</a> or call {PHONE_DISPLAY}.</p>
      </div>
    </div>
  );
}
