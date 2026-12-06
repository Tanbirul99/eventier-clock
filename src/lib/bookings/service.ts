import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { BookingErrorCode, BookingFailure } from "@/lib/bookings/errors";
import { generateBookingReference } from "@/lib/bookings/reference";
import {
  calculateBookingTotal,
  isValidTicketQuantity,
} from "@/lib/bookings/rules";

/**
 * The booking service: the only code that sells tickets.
 *
 * It takes the Prisma client as a parameter (instead of importing the app's
 * server-only client) so integration tests can run it against a real
 * PostgreSQL test database.
 *
 * Overbooking prevention, in one transaction:
 *   1. Read the event for clear error messages (missing, unpublished, started).
 *   2. Reserve the tickets with a single conditional UPDATE:
 *        UPDATE events SET "ticketsSold" = "ticketsSold" + n
 *        WHERE id = $id AND status = 'PUBLISHED'
 *          AND "ticketsSold" + n <= capacity
 *      PostgreSQL locks the row, and a concurrent UPDATE waits for that lock
 *      and then re-checks the WHERE clause against the newly committed row.
 *      So two requests can never both take the last tickets. If no row is
 *      updated, there weren't enough tickets and nothing is written.
 *   3. Create the booking with the price returned by that same UPDATE.
 *   Steps 2 and 3 commit or roll back together. A CHECK constraint
 *   ("ticketsSold" <= capacity) backs this up at the database level.
 */

export type CreateBookingInput = {
  userId: string;
  eventId: string;
  quantity: number;
};

export type CreatedBooking = {
  id: string;
  reference: string;
  quantity: number;
  unitPriceCents: number;
  totalPriceCents: number;
};

export type CreateBookingResult =
  { ok: true; booking: CreatedBooking } | BookingFailure;

export type CreateBookingOptions = {
  /** Current time, for the "has the event started" check. */
  now?: () => Date;
  /** Reference generator (tests use this to force clashes). */
  generateReference?: () => string;
  /** How many fresh references to try if one is already taken. */
  maxReferenceAttempts?: number;
  /** Where unexpected errors are reported (server logs by default). */
  reportError?: (error: unknown) => void;
};

/** Thrown inside the transaction to roll it back with a specific result. */
class BookingRejected extends Error {
  constructor(readonly failure: BookingFailure) {
    super(failure.error);
  }
}

function reject(error: BookingErrorCode, ticketsLeft?: number): never {
  throw new BookingRejected(
    ticketsLeft === undefined
      ? { ok: false, error }
      : { ok: false, error, ticketsLeft },
  );
}

type ReservedRow = { priceCents: number; startsAt: Date };

async function bookInTransaction(
  tx: Prisma.TransactionClient,
  { userId, eventId, quantity }: CreateBookingInput,
  reference: string,
  now: Date,
): Promise<CreatedBooking> {
  // 1. Friendly checks. Not relied on for safety: step 2 re-checks atomically.
  const event = await tx.event.findUnique({
    where: { id: eventId },
    select: { status: true, startsAt: true },
  });
  if (!event) reject("EVENT_NOT_FOUND");
  if (event.status !== "PUBLISHED") reject("EVENT_NOT_PUBLISHED");
  if (event.startsAt <= now) reject("EVENT_STARTED");

  // 2. Atomic, conditional reservation of the tickets.
  const reserved = await tx.$queryRaw<ReservedRow[]>`
    UPDATE "events"
    SET "ticketsSold" = "ticketsSold" + ${quantity},
        "updatedAt" = (NOW() AT TIME ZONE 'UTC')
    WHERE "id" = ${eventId}
      AND "status" = 'PUBLISHED'
      AND "ticketsSold" + ${quantity} <= "capacity"
    RETURNING "priceCents", "startsAt"
  `;

  const row = reserved[0];
  if (!row) {
    // Nothing was updated. Work out why, for an accurate message.
    const current = await tx.event.findUnique({
      where: { id: eventId },
      select: { status: true, capacity: true, ticketsSold: true },
    });
    if (!current) reject("EVENT_NOT_FOUND");
    if (current.status !== "PUBLISHED") reject("EVENT_NOT_PUBLISHED");
    const ticketsLeft = Math.max(current.capacity - current.ticketsSold, 0);
    if (ticketsLeft === 0) reject("SOLD_OUT");
    reject("INSUFFICIENT_TICKETS", ticketsLeft);
  }
  // The start time could have been changed after step 1; the UPDATE above is
  // rolled back if so.
  if (row.startsAt <= now) reject("EVENT_STARTED");

  // 3. The booking, priced on the server from the row we just locked.
  return tx.booking.create({
    data: {
      reference,
      quantity,
      unitPriceCents: row.priceCents,
      totalPriceCents: calculateBookingTotal(row.priceCents, quantity),
      status: "CONFIRMED",
      userId,
      eventId,
    },
    select: {
      id: true,
      reference: true,
      quantity: true,
      unitPriceCents: true,
      totalPriceCents: true,
    },
  });
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

export async function createBooking(
  db: PrismaClient,
  input: CreateBookingInput,
  {
    now = () => new Date(),
    generateReference = generateBookingReference,
    maxReferenceAttempts = 3,
    reportError = (error) =>
      console.error("[booking] transaction failed", error),
  }: CreateBookingOptions = {},
): Promise<CreateBookingResult> {
  if (!isValidTicketQuantity(input.quantity)) {
    return { ok: false, error: "INVALID_QUANTITY" };
  }

  for (let attempt = 0; attempt < maxReferenceAttempts; attempt++) {
    const reference = generateReference();
    try {
      const booking = await db.$transaction(
        (tx) => bookInTransaction(tx, input, reference, now()),
        // Allow time to queue for a connection when many people book at once.
        { maxWait: 10_000, timeout: 15_000 },
      );
      return { ok: true, booking };
    } catch (error) {
      if (error instanceof BookingRejected) return error.failure;
      // The reference was taken (the only unique field we write). The whole
      // transaction, including the ticket reservation, was rolled back, so
      // it is safe to try again with a new reference.
      if (isUniqueViolation(error)) continue;
      reportError(error);
      return { ok: false, error: "TRANSACTION_FAILED" };
    }
  }

  return { ok: false, error: "REFERENCE_CONFLICT" };
}
