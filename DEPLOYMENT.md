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
   - **Root Directory:** leave empty (the Docker build needs the whole repo).
   - **Build Command, Start Command, Pre-deploy Command:** leave all **empty**. Railway builds the
     API from the `Dockerfile` at the repo root, which installs, builds, applies database
     migrations and starts the server by itself. A Start Command here would override it.
     The build log should start with Docker steps (`FROM node:24-slim`); if it shows
     `npm run build` building the website too, Railway didn't use the Dockerfile.
   - **Healthcheck Path:** `/health`
   - **Region:** Southeast Asia (Singapore). Put the Postgres service in the same region.
   - If Railway created a second service for the website (`@legends-hut/web`), delete it:
     the website is hosted on Vercel.
4. **api service → Variables → Raw Editor**, paste and fill in:

   ```
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   NODE_ENV=production
   JWT_SECRET=<new random string>
   WEB_URL=https://thelegendshut.com
   WEB_REVALIDATE_SECRET=<exactly the value of REVALIDATE_SECRET in Vercel>
   RESEND_API_KEY=<your Resend key>
   EMAIL_FROM=The Legends Hut <hello@thelegendshut.com>
   EMAIL_REPLY_TO=thelegendshut@gmail.com
   STAFF_ALERT_EMAIL=thelegendshut@gmail.com
   VAPID_PUBLIC_KEY=<from the command below>
   VAPID_PRIVATE_KEY=<from the command below>
   VAPID_SUBJECT=mailto:thelegendshut@gmail.com
   SEED_SUPER_ADMIN_EMAIL=<the owner's real email>
   SEED_SUPER_ADMIN_PASSWORD=<a strong password>
   SEED_ON_START=true
   ```

   `Postgres` must match the database service's name on the canvas. Don't set `PORT`;
   Railway provides it. Generate each random string on your computer:
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```
   and the push alert keys (one pair for the live site; keep the private key secret):
   ```
   npx web-push generate-vapid-keys
   ```
   `STAFF_ALERT_EMAIL` gets an email for each new room request, party enquiry and contact
   message (comma-separate several addresses). The VAPID keys turn on phone and desktop push
   alerts; without them staff still get the in-dashboard chime.

5. **Deploy** (the "Apply changes" bar → Deploy). In **Deployments → View logs** you should see
   `All migrations have been successfully applied`, `Menu: 156 new items`,
   `Super admin: created ...` and finally `Nest application successfully started`.

6. **Turn the seed off.** In Variables, delete `SEED_ON_START` (or set it to `false`) and apply.
   Seeding again later would re-add menu items staff have deleted.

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

## Resetting the super admin password (developer only)

Use this when the client is locked out of `/admin` (forgotten password, or the account was
deactivated). It changes only that one account: menu, orders, bookings and settings are untouched.

1. Railway → **api → Variables**, add:

   ```
   RESET_SUPER_ADMIN=true
   RESET_SUPER_ADMIN_EMAIL=<the super admin's email>
   RESET_SUPER_ADMIN_PASSWORD=<new password, 12+ characters>
   ```

   `RESET_SUPER_ADMIN_EMAIL` is optional; without it the `SEED_SUPER_ADMIN_EMAIL` account is reset.
   If no account has that email, a new super admin is created.
2. Apply the changes (Railway redeploys). The deploy log shows
   `Super admin reset: new password set for ...`.
3. Give the client the new password, ask them to sign in and change it under **Account**.
4. **Delete `RESET_SUPER_ADMIN`, `RESET_SUPER_ADMIN_EMAIL` and `RESET_SUPER_ADMIN_PASSWORD`** and
   apply again. While `RESET_SUPER_ADMIN=true` stays set, every restart would reset the password
   back to that value.

The reset reactivates the account, makes it a super admin, signs it out of every other device,
and is recorded in the dashboard's audit log. If the new password is shorter than 12 characters
the API refuses to start (the previous deployment keeps running), so check the deploy log.

Locally: `RESET_SUPER_ADMIN_PASSWORD=... npm run admin:reset -w @legends-hut/api`
(uses `DATABASE_URL` from `apps/api/.env`).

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
