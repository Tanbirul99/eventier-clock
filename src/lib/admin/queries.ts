import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { AdminEventFilters } from "@/lib/admin/filters";
import { getBookingStats, getEventBookingTotals } from "@/lib/admin/stats";
import { db } from "@/lib/db";

/**
 * Admin read queries. They are not cached (admins should always see current
 * data) and are only called from pages that have already run requireAdmin().
 */

export const ADMIN_EVENTS_LIMIT = 200;
export const ADMIN_BOOKINGS_LIMIT = 500;

export function getAdminStats() {
  return getBookingStats(db);
}

const adminEventRowSelect = {
  id: true,
  slug: true,
  title: true,
  city: true,
  startsAt: true,
  status: true,
  isFeatured: true,
  capacity: true,
  ticketsSold: true,
  priceCents: true,
} satisfies Prisma.EventSelect;

export type AdminEventRow = Prisma.EventGetPayload<{
  select: typeof adminEventRowSelect;
}> & { bookingValueCents: number };

/** Events for the admin table, newest date first, with booking value per event. */
export async function getAdminEvents(
  filters: AdminEventFilters,
): Promise<{ events: AdminEventRow[]; total: number }> {
  const where: Prisma.EventWhereInput = {
    ...(filters.q
      ? { title: { contains: filters.q, mode: "insensitive" } }
      : {}),
    ...(filters.status ? { status: filters.status } : {}),
  };

  const [events, total] = await Promise.all([
    db.event.findMany({
      where,
      select: adminEventRowSelect,
      orderBy: [{ startsAt: "desc" }, { id: "asc" }],
      take: ADMIN_EVENTS_LIMIT,
    }),
    db.event.count({ where }),
  ]);

  const totals = await getEventBookingTotals(
    db,
    events.map((e) => e.id),
  );
  return {
    events: events.map((event) => ({
      ...event,
      bookingValueCents: totals.get(event.id)?.bookingValueCents ?? 0,
    })),
    total,
  };
}

/** One event with everything the admin detail and edit pages need. */
export async function getAdminEvent(id: string) {
  const [event, totals] = await Promise.all([
    db.event.findUnique({
      where: { id },
      include: { _count: { select: { bookings: true } } },
    }),
    getEventBookingTotals(db, [id]),
  ]);
  if (!event) return null;
  const confirmed = totals.get(id);
  return {
    ...event,
    totalBookings: event._count.bookings,
    confirmedBookings: confirmed?.confirmedBookings ?? 0,
    bookingValueCents: confirmed?.bookingValueCents ?? 0,
  };
}

export type AdminEventDetails = NonNullable<
  Awaited<ReturnType<typeof getAdminEvent>>
>;

/** Bookings for one event (confirmed and cancelled), newest first. */
export function getEventBookings(eventId: string) {
  return db.booking.findMany({
    where: { eventId },
    select: {
      id: true,
      reference: true,
      quantity: true,
      unitPriceCents: true,
      totalPriceCents: true,
      status: true,
      createdAt: true,
      user: { select: { name: true, email: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: ADMIN_BOOKINGS_LIMIT,
  });
}

export type AdminBookingRow = Awaited<
  ReturnType<typeof getEventBookings>
>[number];
