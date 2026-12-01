# The Legends Hut Website

Monorepo for The Legends Hut, Nawinna, Maharagama. Uses npm workspaces.

```
apps/web          Next.js 16 (App Router, Tailwind v4, shadcn/ui): public site, later the admin UI
apps/api          NestJS API (planned, not created yet)
packages/*        Shared types and config (planned)
design-system/    Design tokens and rules (MASTER.md)
```

## Getting started

Requires Node 20.9 or later.

```
npm install
npm run dev        # http://localhost:3000
npm run build
npm run typecheck
npm run lint
```

## Where things live

| What | File |
| --- | --- |
| Contact details, hours, feature toggles (delivery, online payment) | `apps/web/src/lib/site.ts` |
| Menu (transcribed from the printed menu, Nov 2026) | `apps/web/src/data/menu.ts` |
| Rooms (placeholder content) | `apps/web/src/data/rooms.ts` |
| Theme tokens | `apps/web/src/app/globals.css`, `design-system/the-legends-hut/MASTER.md` |

## Front-end only (for now)

There is no API yet. Orders are stored in the browser's localStorage (`src/lib/orders.ts`) so
checkout and the tracking page work end to end; booking, party and contact forms validate and
show a success state but are not sent anywhere. Search the code for `TODO(api)` for the
endpoints the NestJS API needs to provide.

## Content to confirm with the owner

- Room capacities, rates, features and photos (`data/rooms.ts` is placeholder). The room photos are
  general venue shots standing in for real photos of each room: karaoke uses `interior-upstairs.jpg`,
  movie uses `lanterns.jpg`, VIP uses `interior-balcony.jpg`
- Potato Wedges price (missing on the menu)
- Rice items numbered 12 to 16 are missing from the printed menu (numbering jumps from 11 to 17)
- The energy drinks list may continue past "Ride" (page was cut off)
- Spelling: "Banana Piches", "Lamp Rice"; corrected "Plater" to "Platter", "Sizziliyan" to "Sizzling", "Jambo" to "Jumbo", "Thanduri" to "Tandoori", "Tarta" to "Tartar"
- Veg and spicy tags were inferred from dish names
- Pickup time estimate (currently "20 to 30 minutes") and the real domain name
- Policy pages are drafts

Add a dependency to the web app with `npm install <pkg> -w @legends-hut/web`.
Add a shadcn component from `apps/web`: `npx shadcn@latest add <component>`.
