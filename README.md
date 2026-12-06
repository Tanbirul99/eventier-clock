# Eventier Clock

Eventier Clock is an event discovery and ticket booking platform, built as a full-stack portfolio project. Users browse upcoming events, book tickets and manage their bookings. Admins create and publish events.

> **Status:** Phase 5 of 7 (user dashboard and booking management). Payments are simulated; no real tickets are sold.

## Tech stack

- **Next.js 16** (App Router, Cache Components) + **TypeScript** (strict)
- **PostgreSQL** on **Neon**, accessed with **Prisma 7** (`@prisma/adapter-pg`)
- **Auth.js** (NextAuth v5) with email and password, **bcrypt** hashing, **Zod** validation
- **Tailwind CSS 4** + **shadcn/ui** (Base UI primitives)
- **ESLint** + **Prettier**
- Deployed on **Vercel**

## Project structure

```
prisma/
  schema.prisma        # User, Event, Booking models
  migrations/          # SQL migrations (committed)
  seed.ts              # Demo data: 13 events, admin + demo user
prisma.config.ts       # Prisma CLI config (schema, migrations, seed)
public/images/events/  # Category cover images
src/
  app/                 # Routes, root layout, global styles
  auth.config.ts       # Auth.js settings shared with the proxy (no database)
  auth.ts              # Auth.js with the Credentials provider
  proxy.ts             # Optimistic route protection for /dashboard, /admin and /bookings
  components/admin/    # Admin navigation, event form, event actions, tables
  components/auth/     # Login and register forms
  components/bookings/ # Booking panel, form and status badge
  components/dashboard/ # Booking cards, cancel button, profile form
  components/layout/   # Header, footer, navigation, user menu
  components/ui/       # shadcn/ui components
  config/site.ts       # Site name, description, navigation
  lib/admin/           # Admin event service, form validation, statistics, actions
  lib/auth/            # Validation, safe redirects, server actions, session helpers
  lib/bookings/        # Booking rules, service (transaction), action, queries
  lib/db.ts            # Prisma client (server-only)
```

## Authentication and access control

- **Register** at `/register` (name, email, password) and **log in** at `/login`. Passwords are hashed with bcrypt (12 rounds); plain-text passwords are never stored or logged.
- Sessions are **encrypted JWT cookies** (httpOnly, 7 days), signed with `AUTH_SECRET`. The cookie only holds the user id and role, never the password hash.
- Roles are `USER` (default for every new account) and `ADMIN`. Registration ignores any submitted role, so admins can only be created in the database (for example by the seed).
- **Public pages** (`/`, `/events`, `/events/[slug]`) are open to everyone.
- **`/dashboard/*`** needs a signed-in user; **`/admin/*`** needs the `ADMIN` role. Logged-out visitors are sent to `/login?callbackUrl=…` and returned to that page afterwards. Only same-site relative paths are accepted as `callbackUrl`, which prevents open redirects.
- Access is checked in layers: the proxy (`src/proxy.ts`) redirects early, and every protected page and server action checks again on the server against the **database** role (`src/lib/auth/session.ts`: `requireUser`, `requireAdmin`, `assertAdmin`). A removed admin role or deleted account takes effect on the next request; a newly granted admin role takes effect after the user logs in again.

## Ticket booking

- Signed-in users book 1 to 10 tickets (never more than are left) from the booking panel on an event page. Logged-out visitors see a prompt to log in, sold-out and past events show why booking is closed.
- Booking is mocked: no payment is taken. Each booking gets a reference like `EVC-8F3K2Q` and a confirmation page at `/bookings/[id]`, visible only to its owner (anyone else gets "Booking not found").
- The server action (`src/lib/bookings/actions.ts`) only trusts the session user, the event id and the quantity. The price is read from the database and saved as the booking's unit price; the total is calculated on the server.
- **Overbooking prevention** (`src/lib/bookings/service.ts`): inside one PostgreSQL transaction, tickets are reserved with a single conditional update, `UPDATE events SET "ticketsSold" = "ticketsSold" + n WHERE id = … AND status = 'PUBLISHED' AND "ticketsSold" + n <= capacity`, and the booking is created only if that update matched a row. PostgreSQL row locking makes concurrent requests re-check the condition against the latest count, so capacity can't be exceeded, and the reservation and booking commit or roll back together. CHECK constraints (`"ticketsSold" <= capacity`, `total = unit price × quantity`) back this up at the database level.

## User dashboard

- `/dashboard` (signed-in users only) lists the user's own bookings in three sections, selected with `?tab=`: **Upcoming** (confirmed, event not started), **Past** (confirmed, event started) and **History** (every booking, including cancelled ones). Each booking shows the event image, title, date and time, venue, ticket quantity, unit price, total booking value, reference and status.
- A small **profile** form updates the user's display name (validated with Zod, only the signed-in user's row).
- **Cancellation** (`src/lib/bookings/cancel.ts`): a confirmed booking can be cancelled until the event starts. In one transaction, the status changes with a conditional update (`WHERE id = … AND "userId" = … AND status = 'CONFIRMED'`), so concurrent requests can cancel a booking only once, and the tickets are returned with `UPDATE events SET "ticketsSold" = "ticketsSold" - quantity WHERE … AND "ticketsSold" >= quantity`, which can never go negative. Both changes commit or roll back together. Ownership, status and start time are checked on the server; someone else's booking is treated as not found.

## Admin dashboard

- **`/admin`** shows statistics computed from the database: total events, published events, confirmed bookings, tickets sold and total **booking value** (payments are mocked, so this is not revenue). Only `CONFIRMED` bookings count; cancelled bookings are excluded. The numbers come from two aggregate queries run in parallel (`src/lib/admin/stats.ts`).
- **`/admin/events`** lists every event (drafts, published, cancelled) with search by title (`?q=`), a status filter (`?status=`), tickets sold / capacity and booking value per event (one grouped query for the listed events).
- **Create and edit** events at `/admin/events/new` and `/admin/events/[id]/edit`. Input is validated on the server with Zod; prices are converted to integer cents without floating-point maths; the slug is generated from the title and kept unique (`summer-jazz`, `summer-jazz-2`, …), and only changes while the event is a draft. New events start as drafts. The image is a site path or an `https://` URL (external images are not proxied by the image optimizer); left blank, the category cover is used.
- **Capacity** can't be set below the tickets already sold: the update is a conditional write (`WHERE "ticketsSold" <= newCapacity`), so a booking at the same moment can't slip past it.
- **Status changes** on `/admin/events/[id]`: draft → published (publish), published → draft (unpublish), draft or published → cancelled (cancel, final). Publishing or cancelling an event that has started is refused. Status updates are conditional on the status that was checked, so two admins can't apply conflicting changes. Only published events are public and bookable.
- **Cancelling an event** also cancels its confirmed bookings and releases the tickets, in the same transaction. A booking in progress either commits first (and is cancelled with the event) or sees the event is no longer published and fails.
- **Featured** can be toggled for drafts and published events (cancelled events are never featured).
- **Deleting** is only possible for events that have never had a booking, so booking history is never lost; the `bookings → events` foreign key (`ON DELETE RESTRICT`) backs this up.
- Each event page lists its **bookings** (reference, user name and email, quantity, unit price, total, status, date). Admins can view bookings but can't change their status or owner.
- **Authorization:** every admin page calls `requireAdmin()` and every admin server action starts with a database-backed `assertAdmin()` check (`src/lib/admin/actions.ts`), independent of the proxy and of which links the UI shows. A unit test fails if an exported admin action doesn't start with that check.

## Data model

| Model     | Key fields                                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `User`    | name, email (unique), passwordHash (bcrypt), role (`USER` / `ADMIN`)                                                                |
| `Event`   | slug (unique), title, description, category, venue, city, startsAt, priceCents, capacity, ticketsSold, imageUrl, status, isFeatured |
| `Booking` | reference (unique), quantity, unitPriceCents, totalPriceCents, status (`CONFIRMED` / `CANCELLED`), userId, eventId                  |

Prices are stored as integer cents to avoid floating-point rounding.

## Getting started

### Prerequisites

- Node.js 20.9 or newer
- A PostgreSQL database (a free [Neon](https://neon.tech) project works well)

### Setup

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # then fill in the values below
npm run db:deploy           # apply migrations
npm run db:seed             # load demo data
npm run dev                 # http://localhost:3000
```

### Environment variables

| Variable              | Used by         | Description                                                   |
| --------------------- | --------------- | ------------------------------------------------------------- |
| `DATABASE_URL`        | App (runtime)   | Neon **pooled** connection string (host contains `-pooler`)   |
| `DIRECT_URL`          | Prisma CLI      | Neon **direct** connection string, for migrations and seeding |
| `AUTH_SECRET`         | App (runtime)   | Secret that encrypts session cookies (see `.env.example`)     |
| `SEED_ADMIN_EMAIL`    | Seed (optional) | Admin account email (default `admin@eventier.test`)           |
| `SEED_ADMIN_PASSWORD` | Seed            | Admin account password, at least 8 characters                 |
| `SEED_DEMO_EMAIL`     | Seed (optional) | Demo user email (default `demo@eventier.test`)                |
| `SEED_DEMO_PASSWORD`  | Seed            | Demo user password, at least 8 characters                     |

`.env` files are git-ignored. Only `.env.example` (placeholders) is committed.

## Scripts

| Script                     | Description                                                      |
| -------------------------- | ---------------------------------------------------------------- |
| `npm run dev`              | Start the dev server                                             |
| `npm run build`            | Generate the Prisma client and build for production              |
| `npm run lint`             | Run ESLint                                                       |
| `npm run typecheck`        | Generate route types and run `tsc --noEmit`                      |
| `npm test`                 | Run unit tests (Node test runner)                                |
| `npm run test:integration` | Run booking tests against PostgreSQL (needs `TEST_DATABASE_URL`) |
| `npm run test:db:prepare`  | Apply migrations to the `TEST_DATABASE_URL` database             |
| `npm run format`           | Format with Prettier                                             |
| `npm run db:migrate`       | Create and apply a migration (development)                       |
| `npm run db:deploy`        | Apply pending migrations (production)                            |
| `npm run db:seed`          | Seed demo data (safe to run more than once)                      |
| `npm run db:studio`        | Open Prisma Studio                                               |

### Integration tests (PostgreSQL)

The booking service, cancellations and admin event management (including concurrent bookings, cancellations and status changes) are tested against a real PostgreSQL database. Use a **separate, disposable** database whose name contains `test` (a local PostgreSQL or a Neon branch), never the production database: the tests delete all data in it.

```bash
# in .env: TEST_DATABASE_URL="postgresql://postgres@localhost:5432/eventier_test"
npm run test:db:prepare     # apply migrations to the test database
npm run test:integration
```

## Deployment (Vercel)

1. Push the repository to GitHub and import it in Vercel.
2. Add `DATABASE_URL` and `AUTH_SECRET` in the Vercel project settings (Production and Preview). Use a different `AUTH_SECRET` from your local one.
3. Apply migrations to the production database from your machine with `npm run db:deploy`, then run `npm run db:seed`. Migrations are applied explicitly rather than during each build, so preview deployments never change the production schema.

## Roadmap

1. **Project foundation** ✅
2. **Public event discovery** ✅
3. **Authentication and access control** ✅
4. **Ticket booking** ✅
5. **User dashboard** ✅
6. **Admin dashboard and simple statistics** ✅
7. Polish, testing and launch
