import type { PrismaClient } from "@/generated/prisma/client";

/**
 * Booking statistics for the admin dashboard, computed from the database.
 * Only CONFIRMED bookings count towards bookings, tickets and booking value
 * (payments are mocked, so this is "booking value", not revenue).
 */

export type BookingStats = {
  totalEvents: number;
  publishedEvents: number;
  confirmedBookings: number;
  ticketsSold: number;
  bookingValueCents: number;
};

/** All dashboard numbers in two aggregate queries, run in parallel. */
export async function getBookingStats(db: PrismaClient): Promise<BookingStats> {
  const [eventsByStatus, confirmed] = await Promise.all([
    db.event.groupBy({ by: ["status"], _count: { _all: true } }),
    db.booking.aggregate({
      where: { status: "CONFIRMED" },
      _count: { _all: true },
      _sum: { quantity: true, totalPriceCents: true },
    }),
  ]);

  return {
    totalEvents: eventsByStatus.reduce((sum, row) => sum + row._count._all, 0),
    publishedEvents:
      eventsByStatus.find((row) => row.status === "PUBLISHED")?._count._all ??
      0,
    confirmedBookings: confirmed._count._all,
    ticketsSold: confirmed._sum.quantity ?? 0,
    bookingValueCents: confirmed._sum.totalPriceCents ?? 0,
  };
}

export type EventBookingTotals = {
  confirmedBookings: number;
  bookingValueCents: number;
};

/** Confirmed bookings and booking value for each of the given events, in one query. */
export async function getEventBookingTotals(
  db: PrismaClient,
  eventIds: string[],
): Promise<Map<string, EventBookingTotals>> {
  if (eventIds.length === 0) return new Map();
  const rows = await db.booking.groupBy({
    by: ["eventId"],
    where: { status: "CONFIRMED", eventId: { in: eventIds } },
    _count: { _all: true },
    _sum: { totalPriceCents: true },
  });
  return new Map(
    rows.map((row) => [
      row.eventId,
      {
        confirmedBookings: row._count._all,
        bookingValueCents: row._sum.totalPriceCents ?? 0,
      },
    ]),
  );
}
