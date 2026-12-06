# Eventier Clock

Eventier Clock is an event discovery and ticket booking platform, built as a full-stack portfolio project. Visitors browse upcoming concerts, conferences, workshops and more; signed-in users book tickets and manage their bookings; admins create, publish and manage events and see simple booking statistics.

- **Live site:** https://eventier-clock.vercel.app
- **Repository:** https://github.com/Tanbirul99/eventier-clock

> Checkout is **mocked**: no payment is taken and no real tickets are sold.

![Landing page](docs/screenshots/landing.png)

## Try the demo

Open [the login page](https://eventier-clock.vercel.app/login). No password is needed:

| Button                     | What you can try                                                                                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **Continue as demo user**  | Browse events, book tickets (mock checkout), see the confirmation page, and view or cancel bookings in the dashboard  |
| **Continue as demo admin** | View booking statistics, then create, edit, publish, feature, cancel and delete events, and see each event's bookings |

- Both demo accounts are shared by every visitor, so you may see changes made by other people. Please keep it friendly.
- The demo accounts have long random passwords that are never stored or shown, so they can't be used on the normal login form. One-click demo login goes through a separate Auth.js provider that can only sign in to these two fixed accounts (`src/lib/auth/demo.ts`, `src/lib/auth/demo-user.ts`).
- In the code, the demo user is on unless `DEMO_USER_LOGIN="false"`. The demo admin is **off unless `DEMO_ADMIN_LOGIN="true"`**, because an admin can change public events. It is enabled on the live site and always on for the local end-to-end tests.
- Re-running the seed restores the 13 demo events to their original details and recreates any missing demo bookings (see [Migrations and seed](#migrations-and-seed)). Events that visitors add are kept.
- You can also register your own account at `/register`.

## Features

**Public**

- Landing page with search and featured events
- Event listing with search (title, venue, city), category filters and pagination
- Event details page with price, date and time, venue, tickets left and a booking panel
- Clear states for sold-out, past and cancelled events, empty search results, loading and errors
- Page titles and descriptions, share images, `sitemap.xml` and `robots.txt`

**Users**

- Register, log in and log out (email and password, bcrypt hashing)
- Book 1 to 10 tickets per booking, never more than are left
- Booking confirmation page with a reference such as `EVC-8F3K2Q`
- Dashboard with upcoming, past and full booking history
- Cancel a confirmed booking before the event starts (tickets go back on sale)
- Edit your display name

**Admins**

- Statistics: total events, published events, confirmed bookings, tickets sold and total booking value
- Event list with title search, status filter, tickets sold / capacity and booking value
- Create and edit events (new events start as drafts), publish, unpublish, cancel, feature and delete
- Per-event booking list

## Screenshots

| Event listing                                 | Event details                                        |
| --------------------------------------------- | ---------------------------------------------------- |
| ![Event listing](docs/screenshots/events.png) | ![Event details](docs/screenshots/event-details.png) |

| Booking confirmation                                               | User dashboard                                         |
| ------------------------------------------------------------------ | ------------------------------------------------------ |
| ![Booking confirmation](docs/screenshots/booking-confirmation.png) | ![User dashboard](docs/screenshots/user-dashboard.png) |

| Admin dashboard                                          | Admin event list                                       |
| -------------------------------------------------------- | ------------------------------------------------------ |
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Admin event list](docs/screenshots/admin-events.png) |

## Tech stack

- **Next.js 16** (App Router, Server Components, Server Actions, Cache Components) and **TypeScript** (strict)
- **PostgreSQL** on **Neon**, accessed with **Prisma 7** (`@prisma/adapter-pg`)
- **Auth.js** (NextAuth v5) with Credentials providers, JWT sessions, **bcrypt** and **Zod** validation
- **Tailwind CSS 4** and **shadcn/ui** (Base UI primitives), **lucide** icons
- **Vitest** (unit and PostgreSQL integration tests) and **Playwright** (end-to-end tests)
- **ESLint** and **Prettier**
- Deployed on **Vercel**

## Getting started

### Prerequisites

- Node.js 20.9 or newer
- A PostgreSQL database (a free [Neon](https://neon.tech) project works well, or a local PostgreSQL)

### Install and run

```bash
git clone https://github.com/Tanbirul99/eventier-clock.git
cd eventier-clock
npm install                 # also generates the Prisma client
cp .env.example .env        # then fill in the values below
npm run db:deploy           # apply migrations
npm run db:seed             # load demo events and accounts
npm run dev                 # http://localhost:3000
```

### Environment variables

| Variable              | Used by           | Description                                                                                  |
| --------------------- | ----------------- | -------------------------------------------------------------------------------------------- |
| `DATABASE_URL`        | App (runtime)     | PostgreSQL connection string. On Neon, the **pooled** string (host contains `-pooler`)       |
| `DIRECT_URL`          | Prisma CLI        | **Direct** (non-pooled) connection string, used for migrations and seeding                   |
| `AUTH_SECRET`         | App (runtime)     | Secret that encrypts session cookies (generate one as shown in `.env.example`)               |
| `SEED_ADMIN_EMAIL`    | Seed (optional)   | Your own admin account. Created or updated only when both admin variables are set            |
| `SEED_ADMIN_PASSWORD` | Seed (optional)   | Password for that account, at least 8 characters                                             |
| `DEMO_USER_LOGIN`     | App (optional)    | One-click demo user login is on unless this is `"false"`                                     |
| `DEMO_ADMIN_LOGIN`    | App (optional)    | One-click demo admin login is off unless this is `"true"`                                    |
| `TEST_DATABASE_URL`   | Integration tests | A separate, disposable database whose name contains `test`. **All data in it is deleted**    |
| `E2E_DATABASE_URL`    | Playwright tests  | Another disposable database whose name contains `test`; migrated and seeded before the tests |

`.env` files are git-ignored; only `.env.example` (placeholders) is committed. Never put production credentials in the repository.

### Migrations and seed

- `npm run db:deploy` applies the committed SQL migrations (`prisma migrate deploy`). It never resets the database.
- `npm run db:seed` loads 13 realistic events (one draft, one past), the two demo accounts with a few demo bookings, and your own admin account if `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are set.
- The seed is **safe to run more than once, including on production**: it upserts by slug, email and booking reference, moves the demo events back to upcoming dates, deletes nothing, and recalculates each event's `ticketsSold` from its confirmed bookings in a single statement.
- Demo accounts use `@eventier-clock.example` addresses (a reserved domain) and random passwords, so they are always separate from personal accounts.

## Scripts

| Script                     | Description                                                      |
| -------------------------- | ---------------------------------------------------------------- |
| `npm run dev`              | Start the dev server                                             |
| `npm run build`            | Generate the Prisma client and build for production              |
| `npm run lint`             | Run ESLint                                                       |
| `npm run typecheck`        | Generate route types and run `tsc --noEmit`                      |
| `npm run format:check`     | Check formatting with Prettier (`npm run format` to fix)         |
| `npm test`                 | Run the unit tests (Vitest)                                      |
| `npm run test:db:prepare`  | Apply migrations to the `TEST_DATABASE_URL` database             |
| `npm run test:integration` | Run the PostgreSQL integration tests (needs `TEST_DATABASE_URL`) |
| `npm run test:e2e`         | Run the Playwright tests (needs `E2E_DATABASE_URL`)              |
| `npm run db:migrate`       | Create and apply a migration (development only)                  |
| `npm run db:deploy`        | Apply pending migrations                                         |
| `npm run db:seed`          | Seed demo data                                                   |
| `npm run db:studio`        | Open Prisma Studio                                               |

## Testing

**Unit tests** (`src/**/*.test.ts`, Vitest) cover booking rules and quantity validation, availability, booking value calculations, cancellation rules, admin event form validation, status transitions and slugs, safe redirects, auth validation, the demo login switches, session and admin checks (logged out, wrong role, demoted or deleted accounts), and the server actions' authorization: admin actions refuse non-admins before touching the database, and booking actions always use the signed-in user, never ids or prices from the form.

```bash
npm test
```

**Integration tests** (`src/**/*.integration.ts`) run the booking, cancellation, admin event and demo login services against a real PostgreSQL database, including **concurrent** bookings that race for the last tickets, double cancellations and conflicting admin changes. Concurrency safety is proven here, against PostgreSQL, not with mocks. Use a disposable database whose name contains `test`; the suites skip themselves otherwise.

```bash
# in .env: TEST_DATABASE_URL="postgresql://postgres@localhost:5432/eventier_test"
npm run test:db:prepare
npm run test:integration
```

**End-to-end tests** (`e2e/`, Playwright) start the dev server against `E2E_DATABASE_URL`, migrate and seed it, then run:

- a user journey: register, search, open an event, book two tickets, check the confirmation, find the booking on the dashboard and cancel it
- the demo user login, and a regular user being kept out of `/admin`
- an admin journey: demo admin creates an event, checks the draft is hidden, publishes it and finds it bookable on the public site

```bash
npx playwright install chromium   # first time only
npm run test:e2e
```

## How booking works

1. The event page shows the price and tickets left. A signed-in user chooses 1 to 10 tickets and presses **Book now**.
2. The server action (`src/lib/bookings/actions.ts`) takes the user from the session and only the event id and quantity from the form. The price is read from the database and the total is calculated on the server; prices and user ids sent by the browser are ignored.
3. The booking service (`src/lib/bookings/service.ts`) reserves the tickets and creates the booking in one transaction (see below), then the user is sent to `/bookings/[id]`. That page is visible only to the booking's owner; anyone else gets "Booking not found".
4. From the dashboard, the user can cancel a confirmed booking until the event starts. The tickets go back on sale.

### How overbooking is prevented

Checking "are there enough tickets?" and then saving the booking in two steps would let two people buy the last ticket at the same time. Instead, the check and the reservation are one atomic statement inside a PostgreSQL transaction:

```sql
UPDATE events
SET "ticketsSold" = "ticketsSold" + $quantity
WHERE id = $eventId
  AND status = 'PUBLISHED'
  AND "ticketsSold" + $quantity <= capacity
```

- If the update matches no row, the event is sold out (or no longer published) and nothing is booked.
- If it matches, the booking row is created in the same transaction, so the reservation and the booking commit or roll back together.
- PostgreSQL locks the event row during the update. A concurrent booking waits, then re-checks the `WHERE` condition against the new `ticketsSold`, so capacity can never be exceeded.
- **Cancellation** uses the same idea: the booking's status changes only `WHERE id = … AND "userId" = … AND status = 'CONFIRMED'`, so a booking can be cancelled once, and the tickets are released with `"ticketsSold" - quantity WHERE "ticketsSold" >= quantity`, which can never go negative.
- **Admin changes** are conditional too: capacity can't drop below tickets sold, status changes apply only from the status that was checked, and cancelling an event cancels its bookings and releases tickets in the same transaction.
- CHECK constraints (`"ticketsSold" BETWEEN 0 AND capacity`, `total = unit price × quantity`, positive quantities, capacity and non-negative prices) back this up at the database level.

## Security

- Passwords are hashed with bcrypt (12 rounds). Login takes the same time whether or not the email exists.
- Sessions are encrypted, httpOnly JWT cookies holding only the user id and role.
- Access is checked in layers. The proxy (`src/proxy.ts`) redirects early, then every protected page and server action checks again against the **database** role (`requireUser`, `requireAdmin`, `assertAdmin` in `src/lib/auth/session.ts`). A demoted or deleted account loses access on the next request, and a stale session is cleared instead of looping between pages.
- Users can only see and cancel their own bookings; registration can't set a role.
- Redirects after login accept only same-site relative paths, which prevents open redirects.
- Error messages shown to users are generic; database errors are never sent to the browser.
- Only public event data is cached. Session, dashboard, booking and admin data are always read per request.
- Security headers: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy` and `Permissions-Policy`.

## Data model

| Model     | Key fields                                                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `User`    | name, email (unique), passwordHash (bcrypt), role (`USER` / `ADMIN`)                                                                |
| `Event`   | slug (unique), title, description, category, venue, city, startsAt, priceCents, capacity, ticketsSold, imageUrl, status, isFeatured |
| `Booking` | reference (unique), quantity, unitPriceCents, totalPriceCents, status (`CONFIRMED` / `CANCELLED`), userId, eventId                  |

- Event status is `DRAFT`, `PUBLISHED` or `CANCELLED`; only published events are public and bookable.
- Prices are stored as integer cents to avoid floating-point rounding. Each booking keeps the price paid at the time.
- Indexes: `events (status, startsAt)` for the public listing, `events (category)`, `bookings (userId, createdAt)` for the dashboard and `bookings (eventId)` for per-event totals.
- A booking's event can't be deleted (`ON DELETE RESTRICT`), so booking history is never lost.

## Project structure

```
docs/screenshots/        # README screenshots
e2e/                     # Playwright tests and setup
prisma/
  schema.prisma          # User, Event, Booking models
  migrations/            # SQL migrations (committed)
  seed.ts                # Demo events, demo accounts, optional owner admin
public/images/events/    # Category cover images
scripts/                 # Test database helper
src/
  app/                   # Routes: public pages, auth, bookings, dashboard, admin
  auth.config.ts         # Auth.js settings shared with the proxy (no database)
  auth.ts                # Auth.js with the password and demo providers
  proxy.ts               # Optimistic route protection
  components/            # UI by area: admin, auth, bookings, dashboard, events, home, layout, shared, ui (shadcn/ui)
  config/site.ts         # Site name, description, navigation
  lib/
    admin/               # Admin event service, form validation, statistics, actions
    auth/                # Validation, safe redirects, demo login, session checks, actions
    bookings/            # Booking rules, booking and cancellation services, actions, queries
    events/              # Public event queries (cached), availability, search params
    db.ts                # Prisma client (server-only)
  test/                  # Test helpers
```

## Deployment (Vercel)

1. Import the GitHub repository in Vercel.
2. Add `DATABASE_URL` and `AUTH_SECRET` in the Vercel project settings (use a different `AUTH_SECRET` from your local one). Optionally add `DEMO_ADMIN_LOGIN="true"` to show the demo admin.
3. From your machine, with `DIRECT_URL` pointing at the production database, run `npm run db:deploy` and then `npm run db:seed`. Migrations are applied explicitly rather than during each build, so preview deployments never change the production schema.

## Limitations

- **Mock checkout:** there are no real payments, refunds, invoices or emails. "Booking value" is the value of confirmed bookings, not revenue.
- **Shared demo account:** every visitor using the demo user sees the same bookings.
- **No rate limiting** on login, registration or booking, and registration reveals whether an email is already registered.
- **Time zones:** event times are stored and shown as the venue's local time without a time zone, so "event has started" checks (booking and cancellation cut-offs) use UTC and can be off by the venue's UTC offset.
- **List limits:** the admin event list shows up to 200 events and each event shows up to 500 bookings; search narrows the list.
- Event images are paths or `https://` URLs; there are no uploads.
- The demo admin, when enabled, can change public events for everyone until the seed is re-run.
