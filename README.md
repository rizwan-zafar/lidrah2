# Lidrah

Footwear & accessories store: Next.js 16 (App Router) + Prisma + MySQL (XAMPP).
Storefront and admin panel in one app. Payments are not implemented yet (orders are placed as Cash on Delivery).

## Setup (Windows + XAMPP)

1. Start **Apache** and **MySQL** in the XAMPP control panel.
2. Open http://localhost/phpmyadmin, click **New**, create a database named `lidrah` (utf8mb4_general_ci).
3. In this folder:

```bash
copy .env.example .env      # then edit AUTH_SECRET
npm install
npm run db:setup            # creates tables + loads placeholder data
npm run dev
```

4. Open http://localhost:3000

Admin login: `admin@lidrah.com` / `Admin@123` (change it after first login by creating a new admin and removing this one).

If your MySQL root user has a password, change `DATABASE_URL` in `.env`:
`mysql://root:YOURPASSWORD@localhost:3306/lidrah`

## What's included

Storefront: announcement bar, mega-menu, search overlay, cart drawer, homepage sections, collections
(category / collection / men / women / kids / sale / new / best sellers) with price, size and sort filters,
product page with size picker, search, checkout (COD), order confirmation, register/login/account with order
history, blog, CMS pages (about, FAQs, policies, size guide), store locator, newsletter, WhatsApp button.

Admin (`/admin`): dashboard, products (with image upload, sizes/stock), categories and collections, orders
(status updates, restock on cancel), customers, banners, blog, pages, stores, subscribers.

## Notes

- Placeholder images use `/placeholder.svg`. Replace via admin (image URLs or upload).
- Uploads are saved to `public/uploads`. For production hosting use cloud storage instead.
- Rupee prices are whole numbers; dollar prices are stored in cents. Delivery is free.
- Not yet built: payments, reviews, wishlist, coupons, password reset, email notifications.

## Two markets: Pakistan and Worldwide

Tick **Pakistan**, **Worldwide** or both on each product and category (admin panel).

| Box | Who sees it | Product price |
|---|---|---|
| Pakistan | Visitors in Pakistan | Rupees |
| Worldwide | Every other country | US dollars |

A product shows only when it **and** its category are ticked for the visitor's market and it has a price there.
Delivery is free in both markets and payment is cash on delivery. Order amounts are stored as rupees (PKR) or cents (USD).

**Detection** (`proxy.js`, `lib/geo.js`): developer override, then a trusted hosting header, then an IP lookup
(country.is by default). The result is kept in a signed, HTTP-only cookie for one day and renewed while browsing.
If it cannot be determined, the visitor is treated as international.

**To preview locally**, set `GEO_DEV_COUNTRY="PK"` or `"US"` in `.env` and restart `npm run dev`.
Without it, localhost counts as international.

**Before going live**
- Serve the site through a reverse proxy or host that sets `X-Forwarded-For`, or set `GEO_COUNTRY_HEADER`. A Node server exposed directly to the internet can be fooled by a forged header.
- The IP lookup sends visitor IP addresses to an outside service; mention this in the privacy policy and check its usage limits.
- IP location is approximate, and VPN users appear in the VPN's country.

**Database:** `npm run db:push` for a new database. To update an existing one by hand, run the files in `prisma/sql` in order.

**Test** (the override above is ignored by a production server):

```
npm run build
npx next start -p 3100
# in a second terminal (PowerShell)
$env:TEST_BASE_URL="http://localhost:3100"; node scripts/test-availability.mjs
```

## Build check before push

`npm install` switches on a git hook that runs `npm run build` before every `git push`. If the build fails,
nothing is pushed. To switch it on without reinstalling, run `npm run prepare`.
In an emergency, `git push --no-verify` skips the check.

## Deployment

cPanel steps are in [docs/deploy-lidrah.md](docs/deploy-lidrah.md). Production starts with `npm start` (`node server.js`).
