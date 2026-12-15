# The Legends Hut Website

Monorepo for The Legends Hut, Nawinna, Maharagama. Uses npm workspaces.

```
apps/web          Next.js 16: the public site and the admin dashboards (/admin)
apps/api          NestJS 12 API: orders, bookings, menu, Inquiries, staff, settings, emails
design-system/    Design tokens and rules (MASTER.md)
docker-compose.yml  Local PostgreSQL (port 5433)
```

## Getting started

Requires Node 20.9+ and Docker Desktop.

```
npm install
npm run db:up        # start PostgreSQL in Docker
npm run db:migrate   # create the tables
npm run db:seed      # load the menu, rooms, settings and the first super admin
npm run dev:api      # API on http://localhost:4000
npm run dev          # website on http://localhost:3000, dashboard at /admin
```

Environment files (not committed; copy the `.env.example` next to each):

- `apps/api/.env`: database URL, `JWT_SECRET`, email settings, the first super admin's login.
- `apps/web/.env.local`: `API_URL` and `REVALIDATE_SECRET` (must match `WEB_REVALIDATE_SECRET` in the API's file).

The browser talks to the API through the website (`/backend/*`), so staff login cookies stay
on one origin.

## Emails (Resend)

Every customer email has its own template in the brand colours (`apps/api/src/email`):
order placed (items, total, tracking link), order ready, order cancelled, room request
received, booking confirmed (with a note), request declined (reason and note), request lapsed,
booking cancelled, party enquiry received and contact message received.

To turn sending on, paste the key into `apps/api/.env` and restart the API:

```
RESEND_API_KEY="re_..."
EMAIL_FROM="The Legends Hut <hello@your-verified-domain.lk>"
```

`EMAIL_FROM` must be on a domain verified in Resend (SPF and DKIM records added to the domain).
Until a key is set, emails are not sent: they are saved in the outbox with the status
"Not sent (no key)". The owner can preview every template and retry saved emails under
Dashboard > Emails.

The restaurant also gets an email for every new room request, party enquiry and contact
message (not for food orders, which ring on the dashboard instead). They go to
`STAFF_ALERT_EMAIL` (comma-separated for several people), or to `EMAIL_REPLY_TO` when it is empty.
If a room request is still unanswered 3 hours before it lapses, staff get a reminder email too.

### Staff alerts

- **In the dashboard:** every page chimes and shows a pop-up for new orders, room requests,
  enquiries and messages; waiting room requests chime again every 3 minutes. Sound can be
  switched off in the sidebar.
- **Phone and desktop notifications:** each staff member turns them on under Account → Alerts
  on this device. On iPhone the dashboard must first be added to the home screen (Share → Add
  to Home Screen); Android and computers can install it from the browser menu. Push needs
  `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` on the API (`npx web-push generate-vapid-keys`).

## Staff dashboards and roles

Sign in at `/admin`. Roles are checked by the API on every request:

|                                                                                                 | Admin | Super admin |
| ----------------------------------------------------------------------------------------------- | ----- | ----------- |
| Live orders board (sound alert), cancel before the kitchen starts                               | Yes   | Yes         |
| Menu: edit items and prices, sold-out toggle, categories                                        | Yes   | Yes         |
| Rooms: rates and status; bookings: approve/decline, manual bookings, blocked times              | Yes   | Yes         |
| Party Inquiries and contact messages                                                            | Yes   | Yes         |
| Cancel any open order and mark refunds                                                          | No    | Yes         |
| Sales and CSV export, staff accounts, settings (hours, happy hours, toggles), emails, audit log | No    | Yes         |

The first super admin comes from `SEED_SUPER_ADMIN_EMAIL` / `SEED_SUPER_ADMIN_PASSWORD`; change
that password under Account after the first sign-in. Every staff change is in the audit log.
If the owner is locked out, the developer can reset the super admin password with Railway
variables (see "Resetting the super admin password" in DEPLOYMENT.md).

## WhatsApp

A floating WhatsApp button on every page opens a chat with 072 496 9969, with a message
already typed for the page (a room, the menu, an order, a party). Staff can WhatsApp
customers back from the Inquiries page. No WhatsApp account setup is needed.

## Where things live

| What                                                                                | Where                                                                     |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Menu, rooms, opening hours, happy hours, toggles                                    | Managed in the dashboard (stored in PostgreSQL)                           |
| Address, phone, social links                                                        | `apps/web/src/lib/site.ts`                                                |
| First-run menu and rooms (seed data, and the website's fallback if the API is down) | `apps/web/src/data/`                                                      |
| Database schema and migrations                                                      | `apps/api/prisma/`                                                        |
| Email templates                                                                     | `apps/api/src/email/templates.ts`                                         |
| Theme tokens                                                                        | `apps/web/src/app/globals.css`, `design-system/the-legends-hut/MASTER.md` |

## Not done yet

- Delivery zones and fees (delivery stays "coming soon"), PayHere card payments.
- Photo uploads to Cloudflare R2 (menu items take an existing `/images/...` path or an https link for now).
- Captcha on public forms (rate limits are in place), Sentry monitoring, hosting and backups.

## Content to confirm with the owner

- Room capacities and features (`data/rooms.ts`). Rates are confirmed. The Karaoke Hut photo is a
  general venue shot (`interior-upstairs.jpg`), and the Movie Hut (opening soon) uses a generated
  illustration (`movie-hut-placeholder.svg`) until the room is photographed
- Happy hour times for the rooms: set in `data/settings.ts` until the admin dashboard manages them
- Potato Wedges price (missing on the menu)
- Rice items numbered 12 to 16 are missing from the printed menu (numbering jumps from 11 to 17)
- The energy drinks list may continue past "Ride" (page was cut off)
- Spelling: "Banana Piches", "Lamp Rice"; corrected "Plater" to "Platter", "Sizziliyan" to "Sizzling", "Jambo" to "Jumbo", "Thanduri" to "Tandoori", "Tarta" to "Tartar"
- Veg and spicy tags were inferred from dish names
- Pickup time estimate (currently "20 to 30 minutes")
- Policy pages (Terms & Conditions, Privacy Policy, Refund Policy) were written for PayHere approval; the owner should read them once, especially the 2-hour complaint window and refund times in the Refund Policy

Add a dependency to the web app with `npm install <pkg> -w @legends-hut/web`.
Add a shadcn component from `apps/web`: `npx shadcn@latest add <component>`.
