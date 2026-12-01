import Link from 'next/link';
import Logo from './Logo';
import NewsletterForm from './NewsletterForm';
import { WhatsAppIcon } from './Icons';
import SocialIcon from './SocialIcons';
import { getSocialLinks } from '@/lib/social-links';
import { SITE } from '@/lib/utils';
import { PHONE, PHONE_DISPLAY, WHATSAPP_URL, EMAIL } from '@/lib/contact';

const col = (title, links) => (
  <div>
    <h4>{title}</h4>
    <ul>{links.map(([l, h]) => <li key={l}><Link href={h}>{l}</Link></li>)}</ul>
  </div>
);

export default async function Footer() {
  const socials = await getSocialLinks();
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
            <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="ftr-wa"><WhatsAppIcon size={18} className="text-[#25d366]" /> Chat on WhatsApp</a>
            <ul className="mt-4 space-y-2 text-white/80">
              <li><a href={`tel:${PHONE}`}>{PHONE_DISPLAY}</a></li>
              <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
              <li>Mon–Sat, 10am–6pm PKT</li>
            </ul>
            {socials.length > 0 && (
              <>
                <h4 className="mt-6">Follow us</h4>
                <div className="ftr-social">
                  {socials.map((s) => (
                    <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${SITE} on ${s.label}`} title={s.label}><SocialIcon id={s.id} /></a>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
        <div className="ftr-bottom">
          <span>© {new Date().getFullYear()} {SITE}</span>
          <span>Powered by <a href="https://mayonity.com" target="_blank" rel="noopener" className="ftr-powered">MAYONITY</a></span>
          <span><Link href="/pages/privacy-policy">Privacy</Link> · <Link href="/pages/terms-of-service">Terms</Link></span>
        </div>
      </div>
      <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="wa-float" aria-label="Chat on WhatsApp"><WhatsAppIcon size={32} /></a>
    </footer>
  );
}
