import Link from 'next/link';
import { getUser } from '@/lib/auth';

export const metadata = { title: 'Become an affiliate', description: 'Share products from Amazon and other shops on your own page at Lidrah.' };

const STEPS = [
  ['Create your page', 'Sign up and choose a username. Your page lives at lidrah.com/your-name.'],
  ['Add product links', 'Paste a link from Amazon, Daraz, eBay, Etsy or any other shop, with a name and, if you like, a picture and price.'],
  ['Share it', 'Visitors browse and search your picks, then buy on the original website.'],
];

export default async function Affiliate() {
  const user = await getUser();
  return (
    <div className="container-x max-w-3xl py-14">
      <p className="eyebrow">Lidrah affiliates</p>
      <h1 className="mt-2 text-4xl md:text-5xl">Your picks, on your own page</h1>
      <p className="mt-4 text-base leading-7 text-brand/70">List products sold on other websites and share one simple link. No stock, no shipping, no payments to handle.</p>
      <ol className="mt-8 grid gap-4 sm:grid-cols-3">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="rounded-2xl bg-brand-soft p-5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-sm font-semibold text-brand-ivory">{i + 1}</span>
            <h2 className="mt-3 text-xl">{title}</h2>
            <p className="mt-1 text-sm leading-6 text-brand/70">{text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap gap-3">
        {user ? (
          <Link href="/affiliate/dashboard" className="btn">Open my affiliate dashboard</Link>
        ) : (
          <>
            <Link href="/account/register?next=/affiliate/dashboard" className="btn">Register as an affiliate</Link>
            <Link href="/account/login?next=/affiliate/dashboard" className="btn-outline">I already have an account</Link>
          </>
        )}
      </div>
    </div>
  );
}
