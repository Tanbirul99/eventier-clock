# Eventier Clock

Eventier Clock is an event discovery and ticket booking platform, built as a full-stack portfolio project. Users browse upcoming events, book tickets and manage their bookings. Admins create and publish events.

> **Status:** Phase 2 of 7 (public event discovery). Payments are simulated; no real tickets are sold.

## Tech stack

- **Next.js 16** (App Router, Cache Components) + **TypeScript** (strict)
- **PostgreSQL** on **Neon**, accessed with **Prisma 7** (`@prisma/adapter-pg`)
- **Tailwind CSS 4** + **shadcn/ui** (Base UI primitives)
- **ESLint** + **Prettier**
- Deployed on **Vercel**

## Project structure

```
prisma/
  schema.prisma        # User, Event, Booking models
  migrations/          # SQL migrations (committed)
  seed.ts              # Demo data: 12 events, admin + demo user
prisma.config.ts       # Prisma CLI config (schema, migrations, seed)
public/images/events/  # Category cover images
src/
  app/                 # Routes, root layout, global styles
  components/layout/   # Header, footer, navigation, container
  components/ui/       # shadcn/ui components
  config/site.ts       # Site name, description, navigation
  lib/db.ts            # Prisma client (server-only)
```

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
| `SEED_ADMIN_EMAIL`    | Seed (optional) | Admin account email (default `admin@eventier.test`)           |
| `SEED_ADMIN_PASSWORD` | Seed            | Admin account password, at least 8 characters                 |
| `SEED_DEMO_EMAIL`     | Seed (optional) | Demo user email (default `demo@eventier.test`)                |
| `SEED_DEMO_PASSWORD`  | Seed            | Demo user password, at least 8 characters                     |

`.env` files are git-ignored. Only `.env.example` (placeholders) is committed.

## Scripts

| Script               | Description                                         |
| -------------------- | --------------------------------------------------- |
| `npm run dev`        | Start the dev server                                |
| `npm run build`      | Generate the Prisma client and build for production |
| `npm run lint`       | Run ESLint                                          |
| `npm run typecheck`  | Generate route types and run `tsc --noEmit`         |
| `npm test`           | Run unit tests (Node test runner)                   |
| `npm run format`     | Format with Prettier                                |
| `npm run db:migrate` | Create and apply a migration (development)          |
| `npm run db:deploy`  | Apply pending migrations (production)               |
| `npm run db:seed`    | Seed demo data (safe to run more than once)         |
| `npm run db:studio`  | Open Prisma Studio                                  |

## Deployment (Vercel)

1. Push the repository to GitHub and import it in Vercel.
2. Add `DATABASE_URL` in the Vercel project settings (Production and Preview).
3. Apply migrations to the production database from your machine with `npm run db:deploy`, then run `npm run db:seed`. Migrations are applied explicitly rather than during each build, so preview deployments never change the production schema.

## Roadmap

1. **Project foundation** ✅
2. **Public event discovery** ✅
3. Authentication and access control
4. Ticket booking
5. User dashboard
6. Admin dashboard and simple statistics
7. Polish, testing and launch
