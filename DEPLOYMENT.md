# Deploying The Legends Hut

Two parts, two hosts:

| Part | Host | Address |
| --- | --- | --- |
| API + PostgreSQL database | Railway (Singapore region) | `https://api.thelegendshut.com` |
| Website + dashboards | Vercel | `https://thelegendshut.com` |

Deploy in this order: **GitHub → Railway (API) → Vercel (website) → domain DNS → Resend → test.**
The website needs the API's address, so the API goes first.

---

## Step 1. Push the code to GitHub

Railway and Vercel both build from the GitHub repo (`ArteStruo/The-Legends-Hut`).

```
git add -A
git commit -m "Add API, admin dashboards, emails and WhatsApp"
git push origin main
```

Check that `apps/api/.env` and `apps/web/.env.local` were **not** pushed (they are git-ignored).

## Step 2. Create the database and API on Railway

1. Sign in at railway.com with GitHub. **New Project → Deploy from GitHub repo →** choose `The-Legends-Hut`.
   This creates a service for the repo. Rename it `api`.
2. In the project, **+ New → Database → PostgreSQL**. Railway creates it and its `DATABASE_URL`.
3. Open the **api** service → **Settings**:
   - **Region:** Southeast Asia (Singapore). Put the Postgres service in the same region.
   - **Root Directory:** leave empty (the repo root; the API is built as part of the npm workspace).
   - **Config-as-code / Railway config file:** `/apps/api/railway.json`
     (this sets the build command, the start command, the health check `/health`, and runs
     database migrations before each deploy).
4. **api service → Variables**, add:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference to the Postgres service) |
   | `NODE_ENV` | `production` |
   | `JWT_SECRET` | a new random string (see the command below) |
   | `WEB_URL` | `https://thelegendshut.com` |
   | `WEB_REVALIDATE_SECRET` | **exactly** the value you put in Vercel's `REVALIDATE_SECRET` |
   | `RESEND_API_KEY` | your Resend key |
   | `EMAIL_FROM` | `The Legends Hut <hello@thelegendshut.com>` |
   | `EMAIL_REPLY_TO` | `thelegendshut@gmail.com` |
   | `SEED_SUPER_ADMIN_EMAIL` | the owner's real email (used to sign in to `/admin`) |
   | `SEED_SUPER_ADMIN_PASSWORD` | a strong password (change it after first sign-in) |

   Don't set `PORT`; Railway provides it.

   Generate random secrets on your computer:
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

5. **Deploy** (Railway usually starts on its own). Watch **Deployments → logs** until it says
   `Nest application successfully started`. The pre-deploy step creates the tables.

6. **Load the menu, rooms, settings and the owner account (once only).**
   In the api service: **Settings → Deploy → Pre-deploy command**, temporarily change it to:
   ```
   npm run db:deploy -w @legends-hut/api && npm run db:seed -w @legends-hut/api
   ```
   Redeploy, check the logs show `Menu: 156 new items` and `Super admin: created ...`,
   then **change it back** to `npm run db:deploy -w @legends-hut/api` and save.
   (Seeding again later would re-add menu items staff have deleted.)

7. **Give the API its address.** api service → **Settings → Networking → Custom Domain →**
   `api.thelegendshut.com`. Railway shows a CNAME record; add it at your domain's DNS
   (Step 4). Until then you can use the `*.up.railway.app` address Railway generates.

8. Check it: open `https://api.thelegendshut.com/health` (or the railway.app address).
   You should see `{"ok":true,"email":"resend"}`.

## Step 3. Deploy the website on Vercel

1. Vercel → **Add New → Project →** import `The-Legends-Hut`.
2. **Root Directory:** `apps/web`. Framework: Next.js (detected). Leave build and install
   commands as they are.
3. **Environment Variables** (Production and Preview):

   | Variable | Value |
   | --- | --- |
   | `API_URL` | `https://api.thelegendshut.com` (or the railway.app address for now), no trailing slash |
   | `REVALIDATE_SECRET` | the same value as `WEB_REVALIDATE_SECRET` on Railway |

4. **Deploy.** If you change `API_URL` later, **redeploy**: the `/backend` proxy reads it at build time.
5. **Settings → Domains:** add `thelegendshut.com` and `www.thelegendshut.com`.

## Step 4. DNS records at your domain provider

Add the records Vercel and Railway show you. Typically:

| Type | Name | Value | For |
| --- | --- | --- | --- |
| A | `@` | the IP Vercel shows (e.g. `76.76.21.21`) | the website |
| CNAME | `www` | the target Vercel shows (e.g. `cname.vercel-dns.com`) | the website |
| CNAME | `api` | the target Railway shows | the API |
| TXT / MX / CNAME | as shown in Resend | for sending email (Step 5) |

DNS changes can take a few minutes to a few hours.

## Step 5. Verify the domain in Resend

1. Resend → **Domains → Add domain →** `thelegendshut.com`.
2. Add the DNS records Resend lists (SPF, DKIM, and the recommended DMARC) at your domain provider.
3. Wait for **Verified**. Then emails from `hello@thelegendshut.com` will send.
   Replies from customers go to `thelegendshut@gmail.com`.

## Step 6. Test the live site

1. `https://thelegendshut.com` loads, the menu shows prices, the WhatsApp button opens a chat.
2. Sign in at `https://thelegendshut.com/admin` with the owner email and password from Step 2.
   **Change the password** under Account.
3. Place a small test order from your phone: it appears on the Orders board, and the
   confirmation email arrives with the tracking link.
4. Send a test room request and approve it: two emails arrive (received, confirmed).
5. Send a party enquiry and a contact message: each sends its own email.
6. Dashboard → Emails → Sent emails: everything shows **Sent**.
7. Cancel the test order and booking from the dashboard.

## Updating later

Push to `main`: Vercel redeploys the website and Railway redeploys the API automatically
(database migrations run before each API deploy).

## If something goes wrong

| Symptom | Check |
| --- | --- |
| Website shows the menu but forms fail, or `/admin` won't sign in | `API_URL` on Vercel is right and you redeployed; the API `/health` responds |
| Menu changes take minutes to show | `REVALIDATE_SECRET` (Vercel) and `WEB_REVALIDATE_SECRET` (Railway) are identical; `WEB_URL` is the real site address |
| Emails stay "Sending" or fail | Resend domain is **Verified**; `EMAIL_FROM` uses `@thelegendshut.com`, not Gmail |
| API deploy fails at "pre-deploy" | `DATABASE_URL` is set to the Postgres reference; see the deploy logs |
