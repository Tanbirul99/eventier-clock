import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import type { EventFormInput } from "@/lib/admin/event-form";
import { nextAvailableSlug, slugify } from "@/lib/admin/slug";
import {
  checkTransition,
  type EventStatusAction,
} from "@/lib/admin/transitions";

/**
 * Event management for admins. These functions contain the business rules
 * only; who may call them is decided by the server actions in
 * src/lib/admin/actions.ts, which verify the ADMIN role first.
 * They take the Prisma client as a parameter so they can be tested against
 * a real PostgreSQL database.
 */

export type AdminErrorCode =
  | "NOT_FOUND"
  | "NOT_EDITABLE"
  | "START_IN_PAST"
  | "CAPACITY_BELOW_SOLD"
  | "INVALID_TRANSITION"
  | "EVENT_STARTED"
  | "HAS_BOOKINGS"
  | "FAILED";

export type AdminFailure = {
  ok: false;
  error: AdminErrorCode;
  /** Set for CAPACITY_BELOW_SOLD. */
  ticketsSold?: number;
};

export type AdminResult<T> = { ok: true; value: T } | AdminFailure;

type Options = { now?: () => Date };

const SLUG_ATTEMPTS = 5;

function fail(error: AdminErrorCode, ticketsSold?: number): AdminFailure {
  return ticketsSold === undefined
    ? { ok: false, error }
    : { ok: false, error, ticketsSold };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function isForeignKeyViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2003"
  );
}

/** A slug for `title` that no other event uses. */
async function uniqueSlug(
  db: PrismaClient,
  title: string,
  ignoreEventId?: string,
): Promise<string> {
  const base = slugify(title);
  const existing = await db.event.findMany({
    where: {
      slug: { startsWith: base },
      ...(ignoreEventId ? { id: { not: ignoreEventId } } : {}),
    },
    select: { slug: true },
  });
  return nextAvailableSlug(
    base,
    existing.map((e) => e.slug),
  );
}

/** Creates a DRAFT event with a unique slug generated from its title. */
export async function createEvent(
  db: PrismaClient,
  input: EventFormInput,
  { now = () => new Date() }: Options = {},
): Promise<AdminResult<{ id: string; slug: string }>> {
  if (input.startsAt <= now()) return fail("START_IN_PAST");

  for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt++) {
    const slug = await uniqueSlug(db, input.title);
    try {
      const event = await db.event.create({
        data: { ...input, slug, status: "DRAFT", ticketsSold: 0 },
        select: { id: true, slug: true },
      });
      return { ok: true, value: event };
    } catch (error) {
      // Another request took the same slug in the meantime: pick again.
      if (isUniqueViolation(error)) continue;
      throw error;
    }
  }
  return fail("FAILED");
}

/**
 * Updates an event's details. The slug only changes while the event is a
 * draft (published links stay stable). Capacity is updated with a
 * conditional write, so it can never drop below the tickets already sold,
 * even if a booking happens at the same moment.
 */
export async function updateEvent(
  db: PrismaClient,
  eventId: string,
  input: EventFormInput,
  { now = () => new Date() }: Options = {},
): Promise<AdminResult<{ id: string; slug: string }>> {
  const current = await db.event.findUnique({
    where: { id: eventId },
    select: { status: true, startsAt: true, title: true, slug: true },
  });
  if (!current) return fail("NOT_FOUND");
  if (current.status === "CANCELLED") return fail("NOT_EDITABLE");

  const dateChanged = current.startsAt.getTime() !== input.startsAt.getTime();
  if (dateChanged && input.startsAt <= now()) return fail("START_IN_PAST");

  const renameSlug =
    current.status === "DRAFT" && current.title !== input.title;

  for (let attempt = 0; attempt < SLUG_ATTEMPTS; attempt++) {
    const slug = renameSlug
      ? await uniqueSlug(db, input.title, eventId)
      : current.slug;
    try {
      const { count } = await db.event.updateMany({
        where: {
          id: eventId,
          status: { not: "CANCELLED" },
          ticketsSold: { lte: input.capacity },
        },
        data: { ...input, slug },
      });
      if (count === 1) return { ok: true, value: { id: eventId, slug } };

      // Nothing updated: find out why.
      const latest = await db.event.findUnique({
        where: { id: eventId },
        select: { status: true, ticketsSold: true },
      });
      if (!latest) return fail("NOT_FOUND");
      if (latest.status === "CANCELLED") return fail("NOT_EDITABLE");
      return fail("CAPACITY_BELOW_SOLD", latest.ticketsSold);
    } catch (error) {
      if (renameSlug && isUniqueViolation(error)) continue;
      throw error;
    }
  }
  return fail("FAILED");
}

/**
 * Publishes, unpublishes or cancels an event, following the rules in
 * transitions.ts. The status is changed with a conditional update on the
 * status we checked, so two admins can't apply conflicting changes.
 *
 * Business rule for cancelling: the event's confirmed bookings are cancelled
 * with it and the ticket count is reset, in the same transaction. The status
 * update locks the event row, so a booking in progress either commits first
 * (and is then cancelled here) or waits, sees the event is no longer
 * PUBLISHED and fails.
 */
export async function changeEventStatus(
  db: PrismaClient,
  eventId: string,
  action: EventStatusAction,
  { now = () => new Date() }: Options = {},
): Promise<AdminResult<{ status: string; cancelledBookings: number }>> {
  return db.$transaction(
    async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
        select: { status: true, startsAt: true },
      });
      if (!event) return fail("NOT_FOUND");

      const check = checkTransition(
        action,
        event.status,
        event.startsAt,
        now(),
      );
      if (!check.ok) return fail(check.reason);

      const { count } = await tx.event.updateMany({
        where: { id: eventId, status: event.status },
        data: {
          status: check.to,
          // A cancelled event is never featured.
          ...(check.to === "CANCELLED" ? { isFeatured: false } : {}),
        },
      });
      // Someone else changed the status first.
      if (count === 0) return fail("INVALID_TRANSITION");

      let cancelledBookings = 0;
      if (check.to === "CANCELLED") {
        const cancelled = await tx.booking.updateMany({
          where: { eventId, status: "CONFIRMED" },
          data: { status: "CANCELLED" },
        });
        cancelledBookings = cancelled.count;
        await tx.event.update({
          where: { id: eventId },
          data: { ticketsSold: 0 },
        });
      }
      return { ok: true, value: { status: check.to, cancelledBookings } };
    },
    { maxWait: 10_000, timeout: 15_000 },
  );
}

/** Features or unfeatures an event. Cancelled events can't be featured. */
export async function setEventFeatured(
  db: PrismaClient,
  eventId: string,
  featured: boolean,
): Promise<AdminResult<{ isFeatured: boolean }>> {
  const { count } = await db.event.updateMany({
    where: { id: eventId, status: { not: "CANCELLED" } },
    data: { isFeatured: featured },
  });
  if (count === 1) return { ok: true, value: { isFeatured: featured } };
  const exists = await db.event.count({ where: { id: eventId } });
  return fail(exists ? "NOT_EDITABLE" : "NOT_FOUND");
}

/**
 * Deletes an event only if it has never had a booking (confirmed or
 * cancelled), so booking history is never lost. The bookings → events
 * foreign key is ON DELETE RESTRICT, so a booking created at the same moment
 * also makes the delete fail rather than orphaning it.
 */
export async function deleteEvent(
  db: PrismaClient,
  eventId: string,
): Promise<AdminResult<{ id: string }>> {
  const event = await db.event.findUnique({
    where: { id: eventId },
    select: { _count: { select: { bookings: true } } },
  });
  if (!event) return fail("NOT_FOUND");
  if (event._count.bookings > 0) return fail("HAS_BOOKINGS");

  try {
    await db.event.delete({ where: { id: eventId } });
    return { ok: true, value: { id: eventId } };
  } catch (error) {
    if (isForeignKeyViolation(error)) return fail("HAS_BOOKINGS");
    throw error;
  }
}

export function adminErrorMessage({
  error,
  ticketsSold,
}: Omit<AdminFailure, "ok">): string {
  switch (error) {
    case "NOT_FOUND":
      return "This event no longer exists.";
    case "NOT_EDITABLE":
      return "Cancelled events can't be changed.";
    case "START_IN_PAST":
      return "The event date and time must be in the future.";
    case "CAPACITY_BELOW_SOLD":
      return `Capacity can't be lower than the ${ticketsSold ?? "number of"} tickets already sold.`;
    case "INVALID_TRANSITION":
      return "That status change isn't allowed for this event. The page may be out of date; refresh and try again.";
    case "EVENT_STARTED":
      return "This event has already started, so it can't be published or cancelled.";
    case "HAS_BOOKINGS":
      return "This event has bookings, so it can't be deleted. Cancel it instead.";
    case "FAILED":
      return "Something went wrong. Nothing was changed. Please try again.";
  }
}
