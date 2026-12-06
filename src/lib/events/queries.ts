import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { Prisma } from "@/generated/prisma/client";
import type { EventCategory } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import {
  EVENTS_PAGE_SIZE,
  type EventFilters,
} from "@/lib/events/search-params";

/**
 * Public event queries. Every query only returns PUBLISHED events, so drafts
 * and cancelled events never reach public pages.
 *
 * Results are cached for a few minutes ("minutes" profile) and tagged with
 * EVENTS_CACHE_TAG so later phases can refresh them after bookings or edits.
 */
export const EVENTS_CACHE_TAG = "events";

const eventCardSelect = {
  id: true,
  slug: true,
  title: true,
  category: true,
  venue: true,
  city: true,
  startsAt: true,
  priceCents: true,
  capacity: true,
  ticketsSold: true,
  imageUrl: true,
} satisfies Prisma.EventSelect;

export type EventCardData = Prisma.EventGetPayload<{
  select: typeof eventCardSelect;
}>;

export type EventDetailsData = EventCardData & {
  description: string;
  /** Whether the event had already started when this data was loaded. */
  isPast: boolean;
};

export type EventSearchResult = {
  events: EventCardData[];
  total: number;
  page: number;
  pageCount: number;
};

/** Published events that have not started yet. */
function upcomingWhere(now: Date): Prisma.EventWhereInput {
  return { status: "PUBLISHED", startsAt: { gt: now } };
}

function markCached() {
  cacheLife("minutes");
  cacheTag(EVENTS_CACHE_TAG);
}

export async function getFeaturedEvents(limit = 4): Promise<EventCardData[]> {
  "use cache";
  markCached();

  return db.event.findMany({
    where: { ...upcomingWhere(new Date()), isFeatured: true },
    orderBy: { startsAt: "asc" },
    take: limit,
    select: eventCardSelect,
  });
}

export async function getUpcomingEvents({
  limit = 6,
  excludeIds = [],
}: { limit?: number; excludeIds?: string[] } = {}): Promise<EventCardData[]> {
  "use cache";
  markCached();

  return db.event.findMany({
    where: {
      ...upcomingWhere(new Date()),
      ...(excludeIds.length > 0 ? { id: { notIn: excludeIds } } : {}),
    },
    orderBy: { startsAt: "asc" },
    take: limit,
    select: eventCardSelect,
  });
}

/** Number of upcoming events in each category (categories with none are 0). */
export async function getUpcomingCategoryCounts(): Promise<
  Record<EventCategory, number>
> {
  "use cache";
  markCached();

  const rows = await db.event.groupBy({
    by: ["category"],
    where: upcomingWhere(new Date()),
    _count: { _all: true },
  });

  const counts: Record<EventCategory, number> = {
    MUSIC: 0,
    TECH: 0,
    BUSINESS: 0,
    ARTS: 0,
    SPORTS: 0,
    FOOD: 0,
  };
  for (const row of rows) counts[row.category] = row._count._all;
  return counts;
}

/** Searches upcoming events by title, venue or city, with category and paging. */
export async function searchEvents(
  filters: EventFilters,
): Promise<EventSearchResult> {
  "use cache";
  markCached();

  const where: Prisma.EventWhereInput = {
    ...upcomingWhere(new Date()),
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.q
      ? {
          OR: [
            { title: { contains: filters.q, mode: "insensitive" } },
            { venue: { contains: filters.q, mode: "insensitive" } },
            { city: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const total = await db.event.count({ where });
  const pageCount = Math.max(Math.ceil(total / EVENTS_PAGE_SIZE), 1);
  // A page past the end shows the last page instead of an empty grid.
  const page = Math.min(filters.page, pageCount);

  const events = await db.event.findMany({
    where,
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    skip: (page - 1) * EVENTS_PAGE_SIZE,
    take: EVENTS_PAGE_SIZE,
    select: eventCardSelect,
  });

  return { events, total, page, pageCount };
}

/**
 * A published event by slug, including past ones (shown with a "Past event"
 * badge). Returns null for unknown, draft and cancelled events.
 */
export async function getPublicEventBySlug(
  slug: string,
): Promise<EventDetailsData | null> {
  "use cache";
  markCached();

  const event = await db.event.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { ...eventCardSelect, description: true },
  });
  if (!event) return null;

  return { ...event, isPast: event.startsAt.getTime() <= Date.now() };
}

/** Slugs of upcoming published events, used to prerender detail pages. */
export async function getUpcomingEventSlugs(): Promise<string[]> {
  "use cache";
  markCached();

  const events = await db.event.findMany({
    where: upcomingWhere(new Date()),
    select: { slug: true },
  });
  return events.map((event) => event.slug);
}
