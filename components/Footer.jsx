import Link from 'next/link';
import Logo from './Logo';
import NewsletterForm from './NewsletterForm';
import { ChatIcon } from './Icons';
import { SITE } from '@/lib/utils';

const col = (title, links) => (
  <div>
    <h4>{title}</h4>
    <ul>{links.map(([l, h]) => <li key={l}><Link href={h}>{l}</Link></li>)}</ul>
  </div>
);

export default function Footer() {
  const wa = process.env.NEXT_PUBLIC_WHATSAPP || '923000000000';
  return (
    <footer className="ftr dark-bg">
      <div className="ftr-wrap">
        <div className="ftr-grid">
          <div className="ftr-brand">
            <Logo />
            <p className="mt-3 max-w-xs leading-6 text-brand-sand">Everyday footwear and accessories, delivered across Pakistan.</p>
            <p className="mt-6 text-[15px] font-semibold">Stay a step ahead</p>
            <p className="mt-1 text-[11px] text-white/75">New drops, restocks and offers. No spam.</p>
            <NewsletterForm />
          </div>
          {col('Information', [['About ' + SITE, '/pages/about-lidrah'], ['Payment Options', '/pages/payment-options'], ['Blogs', '/blogs'], ['Happy Customers', '/happy-customers'], ['Store Locator', '/stores']])}
          {col('Help', [['Return & Exchange', '/pages/return-exchange'], ['Shoe Size Guide', '/pages/shoe-size-guide'], ['Shipping Policy', '/pages/shipping-policy'], ['Claim Policy', '/pages/claim-policy'], ['Cancellation Policy', '/pages/cancellation-policy'], ['Privacy Policy', '/pages/privacy-policy'], ['FAQs', '/pages/faqs']])}
          <div className="ftr-contact">
            <h4>Get in touch</h4>
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="ftr-wa"><ChatIcon size={17} /> Chat on WhatsApp</a>
            <ul className="mt-4 space-y-2 text-white/80">
              <li>042 00000000</li>
              <li>customercare@lidrah.com</li>
              <li>Mon–Sat, 10am–6pm PKT</li>
            </ul>
          </div>
        </div>
        <div className="ftr-bottom">
          <span>© {new Date().getFullYear()} {SITE}</span>
          <span><Link href="/pages/privacy-policy">Privacy</Link> · <Link href="/pages/terms-of-service">Terms</Link></span>
        </div>
      </div>
      <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="wa-float" aria-label="Chat on WhatsApp"><ChatIcon size={26} /></a>
    </footer>
  );
}
