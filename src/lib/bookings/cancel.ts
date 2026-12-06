import type { Prisma, PrismaClient } from "@/generated/prisma/client";

/**
 * Booking cancellation. Like createBooking, it takes the Prisma client as a
 * parameter so it can be tested against a real PostgreSQL database.
 *
 * Strategy, in one transaction:
 *   1. Load the booking *for this user* to give clear errors (not found,
 *      already cancelled, event started). Not relied on for safety.
 *   2. Flip the status with a conditional update:
 *        UPDATE bookings SET status = 'CANCELLED'
 *        WHERE id = $id AND "userId" = $user AND status = 'CONFIRMED'
 *      PostgreSQL locks the row; a concurrent cancellation waits, re-checks
 *      the WHERE clause, finds the booking already CANCELLED and matches no
 *      row. So only one request can ever cancel a booking.
 *   3. Return the tickets with another conditional update:
 *        UPDATE events SET "ticketsSold" = "ticketsSold" - quantity
 *        WHERE id = $event AND "ticketsSold" >= quantity
 *      which can never make the count negative.
 *   Steps 2 and 3 commit or roll back together; if either fails, nothing
 *   changes. CHECK constraints back this up at the database level.
 */

export type CancelErrorCode =
  | "BOOKING_NOT_FOUND"
  | "ALREADY_CANCELLED"
  | "EVENT_STARTED"
  | "TRANSACTION_FAILED";

export type CancelFailure = { ok: false; error: CancelErrorCode };

export type CancelledBooking = {
  id: string;
  reference: string;
  quantity: number;
  eventId: string;
};

export type CancelBookingResult =
  { ok: true; booking: CancelledBooking } | CancelFailure;

export type CancelBookingOptions = {
  now?: () => Date;
  reportError?: (error: unknown) => void;
};

/** Whether a booking can be cancelled: confirmed, and the event hasn't started. */
export function canCancelBooking(
  booking: { status: "CONFIRMED" | "CANCELLED"; event: { startsAt: Date } },
  now: Date = new Date(),
): boolean {
  return booking.status === "CONFIRMED" && booking.event.startsAt > now;
}

export function cancelErrorMessage(error: CancelErrorCode): string {
  switch (error) {
    case "BOOKING_NOT_FOUND":
      return "We couldn't find this booking in your account.";
    case "ALREADY_CANCELLED":
      return "This booking has already been cancelled.";
    case "EVENT_STARTED":
      return "This event has already started, so the booking can no longer be cancelled.";
    case "TRANSACTION_FAILED":
      return "We couldn't cancel your booking. Nothing was changed. Please try again.";
  }
}

class CancelRejected extends Error {
  constructor(readonly failure: CancelFailure) {
    super(failure.error);
  }
}

function reject(error: CancelErrorCode): never {
  throw new CancelRejected({ ok: false, error });
}

async function cancelInTransaction(
  tx: Prisma.TransactionClient,
  userId: string,
  bookingId: string,
  now: Date,
): Promise<CancelledBooking> {
  // 1. Friendly checks. Someone else's booking looks the same as a missing one.
  const booking = await tx.booking.findFirst({
    where: { id: bookingId, userId },
    select: {
      id: true,
      reference: true,
      quantity: true,
      status: true,
      eventId: true,
      event: { select: { startsAt: true } },
    },
  });
  if (!booking) reject("BOOKING_NOT_FOUND");
  if (booking.status === "CANCELLED") reject("ALREADY_CANCELLED");
  if (booking.event.startsAt <= now) reject("EVENT_STARTED");

  // 2. Atomic status change: only one request can move CONFIRMED → CANCELLED.
  const { count } = await tx.booking.updateMany({
    where: { id: bookingId, userId, status: "CONFIRMED" },
    data: { status: "CANCELLED" },
  });
  if (count === 0) reject("ALREADY_CANCELLED");

  // 3. Return the tickets, never going below zero.
  const released = await tx.$queryRaw<Array<{ startsAt: Date }>>`
    UPDATE "events"
    SET "ticketsSold" = "ticketsSold" - ${booking.quantity},
        "updatedAt" = (NOW() AT TIME ZONE 'UTC')
    WHERE "id" = ${booking.eventId}
      AND "ticketsSold" >= ${booking.quantity}
    RETURNING "startsAt"
  `;
  const row = released[0];
  // No row means the ticket count is inconsistent with the bookings. Roll
  // back rather than make it worse.
  if (!row) throw new Error("Ticket count is lower than the booking quantity.");
  // The event could have been rescheduled after step 1.
  if (row.startsAt <= now) reject("EVENT_STARTED");

  return {
    id: booking.id,
    reference: booking.reference,
    quantity: booking.quantity,
    eventId: booking.eventId,
  };
}

export async function cancelBooking(
  db: PrismaClient,
  { userId, bookingId }: { userId: string; bookingId: string },
  {
    now = () => new Date(),
    reportError = (error) =>
      console.error("[cancel] transaction failed", error),
  }: CancelBookingOptions = {},
): Promise<CancelBookingResult> {
  try {
    const booking = await db.$transaction(
      (tx) => cancelInTransaction(tx, userId, bookingId, now()),
      { maxWait: 10_000, timeout: 15_000 },
    );
    return { ok: true, booking };
  } catch (error) {
    if (error instanceof CancelRejected) return error.failure;
    reportError(error);
    return { ok: false, error: "TRANSACTION_FAILED" };
  }
}
