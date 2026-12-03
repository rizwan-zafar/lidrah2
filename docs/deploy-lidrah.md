# Deploying Lidrah to cPanel

Project-specific steps. Background is in [deployment-cpanel-nextjs-mysql.md](deployment-cpanel-nextjs-mysql.md).

Replace `YOURUSER`, `lidrah` and `yourdomain.com` with your own values.

## 1. Database (once)

1. cPanel > **MySQL Databases**: create a database and a user, and give the user **All Privileges**.
2. On your PC: `npm run db:export` writes `deploy/lidrah-database.sql`.
3. cPanel > **phpMyAdmin**: select the new, empty database > **Import** that file.
4. Create your admin account. On your PC (PowerShell):

   ```powershell
   $env:ADMIN_PASSWORD="a-long-password-of-your-own"; node scripts/create-admin.js you@yourdomain.com --sql
   ```

   Paste the printed SQL into phpMyAdmin > **SQL** and run it.

The export contains products, categories, pages and other content. It leaves out accounts, orders and subscribers.
**Never run `npm run db:setup` or `npm run db:seed` on the live site**: they are for sample data.

## 2. Node.js app (once)

cPanel > **Setup Node.js App** > Create:

| Setting | Value |
| --- | --- |
| Node.js version | 24 (must match `NODE_VERSION` in the workflow) |
| Application mode | Production |
| Application root | `lidrah` (that is `/home/YOURUSER/lidrah`, outside `public_html`) |
| Application URL | your domain |
| Startup file | `server.js` |

Do not click **Run NPM Install**: packages arrive ready-built. Copy the "source .../activate" path shown at the top.
Turn on **AutoSSL** for the domain: logins only work over HTTPS.

## 3a. Automatic deploy with GitHub Actions

1. cPanel > **SSH Access**: generate or import a key and **Authorize** it.
2. GitHub > repository > Settings > Secrets and variables > Actions.

| Secret | Value |
| --- | --- |
| `CPANEL_HOST` | server hostname or IP |
| `CPANEL_USERNAME` | cPanel user name |
| `CPANEL_PORT` | SSH port, usually `22` |
| `CPANEL_SSH_KEY` | the whole private key |
| `CPANEL_SSH_PASSPHRASE` | only if the key has one |
| `CPANEL_KNOWN_HOSTS` | recommended: output of `ssh-keyscan -p 22 your-host` |
| `CPANEL_APP_PATH` | `/home/YOURUSER/lidrah` |
| `CPANEL_NODEVENV` | `/home/YOURUSER/nodevenv/lidrah/24/bin/activate` |
| `ENV_DATABASE_URL` | `mysql://DBUSER:PASSWORD@127.0.0.1:3306/DBNAME` |
| `ENV_AUTH_SECRET` | random text, 32+ characters |
| `ENV_NEXT_PUBLIC_SITE_URL` | `https://yourdomain.com` |

URL-encode special characters in the database password (`@` → `%40`, `#` → `%23`, `&` → `%26`, `'` → `%27`).

| Variable (not secret) | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_NAME` | optional, defaults to `Lidrah` |
| `GEO_COUNTRY_HEADER` | only behind Cloudflare: `cf-ipcountry` |

3. Commit and push to `master` (or run **Deploy to cPanel** from the Actions tab).
   Each push to `main` or `master` deploys.

## 3b. Manual deploy instead

On Linux or WSL (not plain Windows):

```bash
npm ci
NEXT_PUBLIC_SITE_URL=https://yourdomain.com ./scripts/cpanel-pack.sh
```

Upload `lidrah-cpanel.tar.gz` with File Manager, extract into `/home/YOURUSER/lidrah`, create `.env` there
(see below), then **Restart** in Setup Node.js App.

```env
NODE_ENV="production"
DATABASE_URL="mysql://DBUSER:PASSWORD@127.0.0.1:3306/DBNAME"
AUTH_SECRET="random-text-of-32-characters-or-more"
NEXT_PUBLIC_SITE_URL="https://yourdomain.com"
```

Phone, WhatsApp and email are set in `lib/contact.js`. `NEXT_PUBLIC_*` values are fixed when the site is built. Changing them needs a new build.
Do not set `GEO_DEV_COUNTRY` on the server (it is ignored there).

## 4. Uploaded photos (once)

Upload the files in `deploy/uploads/` to `/home/YOURUSER/lidrah/public/uploads/`.
Deploys never delete that folder. Include it in your backups.

## 5. Check the live site

- [ ] Home page, a product page and `/_next/static/...` styles load over `https://`.
- [ ] Sign in to `/admin`, upload a photo and confirm it shows in the store.
- [ ] Place a test order, check it in admin, then cancel it.
- [ ] From Pakistan you see rupee prices. From another country (or a VPN) you see US$ prices.
- [ ] Country cannot be faked. From **outside Pakistan**, run
      `curl -s -D - -o /dev/null -H "X-Forwarded-For: 39.32.0.1" https://yourdomain.com/`
      and then open a Pakistan-only product with the returned cookie: it must show "not found".
      If it opens, set `GEO_COUNTRY_HEADER` through Cloudflare, or ask the host which header carries the visitor's address.
- [ ] If every visitor is treated as international, the server is not receiving visitor addresses: same fix.

## Later database changes

Back up first. With SSH, in the app folder (after activating the Node environment):

```bash
npx prisma migrate resolve --applied 0_init   # once, because the first import was done by hand
npx prisma migrate deploy
```

Without SSH, import the new `migration.sql` with phpMyAdmin.

## Customer addresses

Once, on an existing live database: back up, then phpMyAdmin > your Lidrah database > SQL, run
`prisma/migrations/2_user_address/migration.sql`. Do this **before** uploading the new code, or sign-in will fail.

## Email (hello@lidrah.com)

1. **Database** (once): back up, then phpMyAdmin > your Lidrah database > SQL, run
   `prisma/migrations/3_email_verification/migration.sql`, then `4_block_customers` and `5_email_otp` the same way.
   Do this **before** uploading the new code.
2. cPanel > **Email Accounts**: make sure `hello@lidrah.com` exists, then open **Connect Devices** for its outgoing server.
3. Add GitHub secrets `ENV_SMTP_HOST`, `ENV_SMTP_PORT` (usually 465), `ENV_SMTP_USER` (`hello@lidrah.com`) and
   `ENV_SMTP_PASS`, or put the `SMTP_...` lines in the server's `.env`. Restart the app.
   In `.env`, write a `$` in the password as `\$`; a password containing `'` will not work.
4. cPanel > **Email Deliverability**: repair SPF and DKIM for the domain, or messages are likely to land in spam.
5. Register a test account (a 6-digit code is emailed) and place a test order; check both emails arrive.
   To test the settings on their own: `node scripts/test-mail.js you@example.com`.

Until `SMTP_HOST`, `SMTP_USER` and `SMTP_PASS` are all set, no email is sent and new accounts are not asked to verify.

## Blocking customers

Once, on an existing live database: back up, then phpMyAdmin > your Lidrah database > SQL, run
`prisma/migrations/4_block_customers/migration.sql`. Do this **before** uploading the new code, or sign-in will fail.

## US-style addresses

Once, on an existing live database: back up, then phpMyAdmin > your Lidrah database > SQL, run
`prisma/migrations/6_us_address/migration.sql`. Do this **before** pushing the new code, or sign-in will fail.

## Social media links

Once, on an existing live database: phpMyAdmin > your Lidrah database > SQL, run
`prisma/migrations/7_site_settings/migration.sql`. Then add the links in **Admin > Social media**.

## Hand Made tick box

Once, on an existing live database: back up, then phpMyAdmin > your Lidrah database > SQL, run
`prisma/migrations/8_handmade_tick/migration.sql`. Do this **before** pushing the new code, or product pages will fail.

## Product reviews

Once, on an existing live database: phpMyAdmin > your Lidrah database > SQL, run
`prisma/migrations/9_product_reviews/migration.sql`. Then add reviews on each product's admin page.

## Affiliate pages

Once, on an existing live database: back up, then phpMyAdmin > your Lidrah database > SQL, run
`prisma/migrations/10_affiliates/migration.sql` (after `7_site_settings`). New affiliate pages wait for approval in
**Admin > Affiliates** unless you turn that off there.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Error about `AUTH_SECRET` | Set a long random value in `.env`, restart |
| Pages show errors, home fails | Check `DATABASE_URL` (127.0.0.1, encoded password), restart |
| "Table ... doesn't exist" | Import `deploy/lidrah-database.sql`; table names are case-sensitive |
| 503 or app not starting | Read the log in Setup Node.js App / `stderr.log`; confirm Node 24 is selected |
| Restart fails mentioning `node_modules` | CloudLinux expects a symlink: restart with `touch tmp/restart.txt` instead, or ask the host |

## Card payments (Stripe), outside Pakistan only

Pakistan pays cash on delivery. Other countries pay on Stripe's payment page. Until the keys below
are set, they see **Order on WhatsApp** instead.

Use only a Stripe account that belongs to the business selling on this site and that Stripe has approved for it.

1. **Database** (once, on an existing live database): phpMyAdmin > your Lidrah database > SQL, run
   `prisma/migrations/1_card_payments/migration.sql`. Do this **before** uploading the new code.
2. Stripe Dashboard > **Developers > API keys**: copy the secret key (start with a **test** key, `sk_test_...`).
3. Stripe Dashboard > **Developers > Webhooks** > add endpoint `https://yourdomain.com/api/stripe/webhook`
   with the events `checkout.session.completed`, `checkout.session.expired`,
   `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`. Copy its signing secret (`whsec_...`).
4. Add them as GitHub secrets `ENV_STRIPE_SECRET_KEY` and `ENV_STRIPE_WEBHOOK_SECRET`, or put
   `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in the server's `.env`. Restart the app.
5. From outside Pakistan (or a VPN), place an order with test card `4242 4242 4242 4242`, any future date and CVC.
   The order must show **Paid** in admin. Then switch both settings to the live key and a live webhook secret.

Unpaid orders hold stock for about 30 minutes, then are cancelled. Refunds are made in the Stripe dashboard;
change the order to Cancelled in admin afterwards to restock it.
