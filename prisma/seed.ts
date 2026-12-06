/**
 * Seeds demo data: 1 admin, 1 demo user, 13 events (11 published, 1 draft,
 * 1 cancelled) and a few demo bookings.
 * Safe to run more than once: records are upserted by their unique keys.
 *
 * Run with: npm run db:seed
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

import {
  type EventCategory,
  type EventStatus,
  PrismaClient,
  Role,
} from "../src/generated/prisma/client";

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("Set DIRECT_URL or DATABASE_URL before seeding.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const BCRYPT_ROUNDS = 12;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.length < 8) {
    throw new Error(`${name} must be set and at least 8 characters long.`);
  }
  return value;
}

/**
 * A date `days` from today at `hour` o'clock venue-local time, so demo events
 * stay upcoming. Venue-local times are stored as UTC wall-clock time (see
 * src/lib/format.ts), so the result is the same wherever the seed runs.
 */
function daysFromNow(days: number, hour: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

type SeedEvent = {
  slug: string;
  title: string;
  description: string;
  category: EventCategory;
  venue: string;
  city: string;
  startsAt: Date;
  priceCents: number;
  capacity: number;
  status: EventStatus;
  isFeatured?: boolean;
};

const coverFor = (category: EventCategory) =>
  `/images/events/${category.toLowerCase()}.svg`;

const events: SeedEvent[] = [
  {
    slug: "midnight-jazz-sessions",
    title: "Midnight Jazz Sessions",
    description:
      "An intimate evening of modern jazz with a rotating lineup of local quartets. Doors open an hour early for drinks and small plates.",
    category: "MUSIC",
    venue: "The Blue Lantern",
    city: "Chicago",
    startsAt: daysFromNow(9, 21),
    priceCents: 3500,
    capacity: 120,
    status: "PUBLISHED",
    isFeatured: true,
  },
  {
    slug: "indie-rooftop-live",
    title: "Indie Rooftop Live",
    description:
      "Three up-and-coming indie bands, one rooftop and a sunset view of the skyline. Standing room only.",
    category: "MUSIC",
    venue: "Skyline Terrace",
    city: "Austin",
    startsAt: daysFromNow(21, 19),
    priceCents: 2800,
    capacity: 250,
    status: "PUBLISHED",
  },
  {
    slug: "fullstack-dev-summit",
    title: "Full-Stack Dev Summit",
    description:
      "A one-day conference on modern web development: React Server Components, edge databases, testing strategy and shipping faster with small teams.",
    category: "TECH",
    venue: "Harborview Convention Center",
    city: "San Francisco",
    startsAt: daysFromNow(14, 9),
    priceCents: 14900,
    capacity: 400,
    status: "PUBLISHED",
    isFeatured: true,
  },
  {
    slug: "ai-builders-meetup",
    title: "AI Builders Meetup",
    description:
      "Lightning talks and live demos from engineers building practical AI products. Networking and pizza afterwards.",
    category: "TECH",
    venue: "Foundry Co-Working",
    city: "Seattle",
    startsAt: daysFromNow(6, 18),
    priceCents: 0,
    capacity: 80,
    status: "PUBLISHED",
  },
  {
    slug: "startup-pitch-night",
    title: "Startup Pitch Night",
    description:
      "Ten early-stage founders pitch to a panel of investors. Vote for the audience favourite and meet the teams.",
    category: "BUSINESS",
    venue: "Mercer Hall",
    city: "New York",
    startsAt: daysFromNow(17, 18),
    priceCents: 2000,
    capacity: 150,
    status: "PUBLISHED",
  },
  {
    slug: "product-leadership-workshop",
    title: "Product Leadership Workshop",
    description:
      "A hands-on half-day workshop on roadmapping, prioritisation and running effective product reviews.",
    category: "BUSINESS",
    venue: "Northgate Business Center",
    city: "Boston",
    startsAt: daysFromNow(28, 10),
    priceCents: 8900,
    capacity: 40,
    status: "PUBLISHED",
  },
  {
    slug: "modern-art-after-dark",
    title: "Modern Art After Dark",
    description:
      "Late-night access to the contemporary wing with guided tours, live music and a pop-up bar.",
    category: "ARTS",
    venue: "Riverside Gallery",
    city: "Los Angeles",
    startsAt: daysFromNow(11, 20),
    priceCents: 2500,
    capacity: 200,
    status: "PUBLISHED",
    isFeatured: true,
  },
  {
    slug: "improv-comedy-showcase",
    title: "Improv Comedy Showcase",
    description:
      "The city's best improv troupes take audience suggestions and turn them into an evening of unscripted comedy.",
    category: "ARTS",
    venue: "Second Act Theater",
    city: "Chicago",
    startsAt: daysFromNow(4, 20),
    priceCents: 1800,
    capacity: 30,
    status: "PUBLISHED",
  },
  {
    slug: "city-half-marathon",
    title: "City Half Marathon",
    description:
      "A scenic 21 km route along the waterfront. Includes race bib, timing chip, finisher medal and post-race brunch.",
    category: "SPORTS",
    venue: "Lakeshore Park",
    city: "Denver",
    startsAt: daysFromNow(35, 7),
    priceCents: 6500,
    capacity: 500,
    status: "PUBLISHED",
  },
  {
    slug: "street-food-festival",
    title: "Street Food Festival",
    description:
      "Over thirty food trucks, craft drinks and live DJs across a full weekend afternoon. Entry includes three tasting tokens.",
    category: "FOOD",
    venue: "Union Market Square",
    city: "Portland",
    startsAt: daysFromNow(24, 12),
    priceCents: 1500,
    capacity: 600,
    status: "PUBLISHED",
    isFeatured: true,
  },
  {
    slug: "wine-and-cheese-tasting",
    title: "Wine & Cheese Tasting",
    description:
      "A guided tasting of six regional wines paired with artisan cheeses, led by a certified sommelier.",
    category: "FOOD",
    venue: "Vineyard Cellar Room",
    city: "Napa",
    startsAt: daysFromNow(42, 17),
    priceCents: 5500,
    capacity: 24,
    status: "DRAFT",
  },
  {
    slug: "basketball-skills-clinic",
    title: "Basketball Skills Clinic",
    description:
      "A coached clinic covering shooting form, footwork and game IQ for adult players of every level.",
    category: "SPORTS",
    venue: "Eastside Community Arena",
    city: "Atlanta",
    startsAt: daysFromNow(-10, 10),
    priceCents: 3000,
    capacity: 60,
    status: "PUBLISHED",
  },
  {
    slug: "harbor-lights-boat-party",
    title: "Harbor Lights Boat Party",
    description:
      "An evening cruise around the harbor with a live DJ, sunset views and a rooftop deck. Cancelled due to vessel maintenance.",
    category: "MUSIC",
    venue: "Pier 39 Marina",
    city: "San Francisco",
    startsAt: daysFromNow(19, 19),
    priceCents: 4500,
    capacity: 180,
    status: "CANCELLED",
  },
];

/** Demo bookings for the demo user: [reference, event slug, quantity]. */
const demoBookings: Array<[string, string, number]> = [
  ["EVC-DEMO01", "midnight-jazz-sessions", 2],
  ["EVC-DEMO02", "fullstack-dev-summit", 1],
  ["EVC-DEMO03", "basketball-skills-clinic", 1],
];

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@eventier.test";
  const demoEmail = process.env.SEED_DEMO_EMAIL ?? "demo@eventier.test";
  const [adminHash, demoHash] = await Promise.all([
    bcrypt.hash(requireEnv("SEED_ADMIN_PASSWORD"), BCRYPT_ROUNDS),
    bcrypt.hash(requireEnv("SEED_DEMO_PASSWORD"), BCRYPT_ROUNDS),
  ]);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash: adminHash, role: Role.ADMIN },
    create: {
      name: "Eventier Admin",
      email: adminEmail,
      passwordHash: adminHash,
      role: Role.ADMIN,
    },
  });

  const demoUser = await prisma.user.upsert({
    where: { email: demoEmail },
    update: { passwordHash: demoHash },
    create: {
      name: "Demo User",
      email: demoEmail,
      passwordHash: demoHash,
      role: Role.USER,
    },
  });

  for (const event of events) {
    const data = {
      ...event,
      isFeatured: event.isFeatured ?? false,
      imageUrl: coverFor(event.category),
    };
    await prisma.event.upsert({
      where: { slug: event.slug },
      update: data,
      create: data,
    });
  }

  for (const [reference, slug, quantity] of demoBookings) {
    const event = await prisma.event.findUniqueOrThrow({ where: { slug } });
    await prisma.booking.upsert({
      where: { reference },
      update: {},
      create: {
        reference,
        quantity,
        unitPriceCents: event.priceCents,
        totalPriceCents: event.priceCents * quantity,
        userId: demoUser.id,
        eventId: event.id,
      },
    });
  }

  // Keep ticketsSold consistent with confirmed bookings.
  const sold = await prisma.booking.groupBy({
    by: ["eventId"],
    where: { status: "CONFIRMED" },
    _sum: { quantity: true },
  });
  await prisma.event.updateMany({ data: { ticketsSold: 0 } });
  for (const row of sold) {
    await prisma.event.update({
      where: { id: row.eventId },
      data: { ticketsSold: row._sum.quantity ?? 0 },
    });
  }

  const [userCount, eventCount, bookingCount] = await Promise.all([
    prisma.user.count(),
    prisma.event.count(),
    prisma.booking.count(),
  ]);
  console.log(
    `Seed complete: ${userCount} users, ${eventCount} events, ${bookingCount} bookings.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
