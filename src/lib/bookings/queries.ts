import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { isValidId } from "@/lib/bookings/validation";
import { db } from "@/lib/db";

const bookingDetailsSelect = {
  id: true,
  reference: true,
  quantity: true,
  unitPriceCents: true,
  totalPriceCents: true,
  status: true,
  createdAt: true,
  event: {
    select: {
      slug: true,
      title: true,
      startsAt: true,
      venue: true,
      city: true,
      imageUrl: true,
      status: true,
    },
  },
} satisfies Prisma.BookingSelect;

export type BookingDetails = Prisma.BookingGetPayload<{
  select: typeof bookingDetailsSelect;
}>;

/**
 * A booking, only if it belongs to the given user. Someone else's booking
 * gives the same result as one that doesn't exist (null), so ids can't be
 * probed. Not cached: it is private, per-user data.
 */
export async function getBookingForUser(
  bookingId: string,
  userId: string,
): Promise<BookingDetails | null> {
  if (!isValidId(bookingId)) return null;
  return db.booking.findFirst({
    where: { id: bookingId, userId },
    select: bookingDetailsSelect,
  });
}

/**
 * All of a user's bookings, newest first, for the dashboard. Only bookings
 * owned by `userId` are ever returned. Capped as a safety limit.
 */
export async function getUserBookings(
  userId: string,
  limit = 200,
): Promise<BookingDetails[]> {
  return db.booking.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: bookingDetailsSelect,
  });
}
