import { Suspense } from 'react';
import './globals.css';
import './motion.css';
import Motion from '@/components/Motion';
import CartProvider from '@/components/CartProvider';
import CartDrawer from '@/components/CartDrawer';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import StoreOnly from '@/components/SiteChrome';
import MarketWatch from '@/components/MarketWatch';
import WelcomeToast from '@/components/WelcomeToast';
import PageLoader from '@/components/PageLoader';
import { getUser } from '@/lib/auth';
import { getCountry, getHiddenCategories } from '@/lib/country';
import { filterNav } from '@/lib/nav';
import { readMenu } from '@/lib/menu-store';
import { availableProducts, currencyFor, isHome } from '@/lib/availability';
import { prisma } from '@/lib/prisma';
import { handmadeWhere } from '@/lib/handmade';

// loaded with <link> because the bundler drops remote @import rules from stylesheets
const FONTS = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Jost:wght@300;400;500;600&display=swap';

export const dynamic = 'force-dynamic';

export const metadata = {
  ...(process.env.NEXT_PUBLIC_SITE_URL && { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL) }),
  title: { default: 'Lidrah | Handmade Leather Boots, Loafers & Shoes', template: '%s | Lidrah' },
  description: 'Shop handmade leather boots, loafers, brogues and bags at Lidrah. Free delivery on every order, with easy exchanges and worldwide shipping.',
  openGraph: {
    type: 'website',
    siteName: 'Lidrah',
    title: 'Lidrah | Handmade Leather Boots, Loafers & Shoes',
    description: 'Handmade leather boots, loafers, brogues and bags. Free delivery on every order, with worldwide shipping.',
    ...(process.env.NEXT_PUBLIC_SITE_URL && { url: process.env.NEXT_PUBLIC_SITE_URL }),
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lidrah | Handmade Leather Boots, Loafers & Shoes',
    description: 'Handmade leather footwear and bags. Free delivery, worldwide shipping.',
  },
};

export default async function RootLayout({ children }) {
  const user = await getUser();
  const country = await getCountry();
  const hidden = await getHiddenCategories(country);
  const { menu } = await readMenu();
  // the Hand Made button appears once this visitor can buy at least one hand made product
  const handmade = !!(await prisma.product.findFirst({ where: availableProducts(country, handmadeWhere), select: { id: true } }));
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={FONTS} />
        {/* Google Analytics 4 — only on the production build, and only on the live domain
            (so local dev and any non-live host never send hits) */}
        {process.env.NODE_ENV === 'production' && (
          <>
            <script async src="https://www.googletagmanager.com/gtag/js?id=G-YWNJXY662D"></script>
            <script
              dangerouslySetInnerHTML={{
                __html:
                  "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}" +
                  "if(location.hostname==='lidrah.com'||location.hostname==='www.lidrah.com'){" +
                  "gtag('js',new Date());gtag('config','G-YWNJXY662D');}",
              }}
            />
          </>
        )}
      </head>
      <body>
        <PageLoader />
        <CartProvider currency={currencyFor(country)}>
          <StoreOnly>
            <div className="announce">Free delivery on all orders</div>
            <Suspense>
              <Header user={user ? { name: user.name } : null} nav={filterNav(menu, hidden)} hidden={hidden} handmade={handmade} />
            </Suspense>
          </StoreOnly>
          <main className="min-h-[60vh]">{children}</main>
          <StoreOnly>
            <MarketWatch home={isHome(country)} />
            <Motion />
            <Footer />
          </StoreOnly>
          <CartDrawer />
          <WelcomeToast />
        </CartProvider>
      </body>
    </html>
  );
}
