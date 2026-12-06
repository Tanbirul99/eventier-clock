"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";
import { cancelBooking, cancelErrorMessage } from "@/lib/bookings/cancel";
import { parseDashboardTab } from "@/lib/bookings/dashboard";
import {
  type BookingErrorCode,
  bookingErrorMessage,
} from "@/lib/bookings/errors";
import { createBooking } from "@/lib/bookings/service";
import { bookingInputSchema, isValidId } from "@/lib/bookings/validation";
import { db } from "@/lib/db";
import { EVENTS_CACHE_TAG } from "@/lib/events/queries";

export type BookingFormState = {
  error?: string;
  code?: BookingErrorCode;
};

/** Failures that mean the event page is showing out-of-date availability. */
const STALE_AVAILABILITY: BookingErrorCode[] = [
  "SOLD_OUT",
  "INSUFFICIENT_TICKETS",
  "EVENT_STARTED",
  "EVENT_NOT_PUBLISHED",
  "EVENT_NOT_FOUND",
];

/**
 * Books tickets for the signed-in user. Only the event id and quantity are
 * read from the form: the user comes from the session, and the price and
 * total are calculated by the booking service from the database.
 */
export async function bookTicketsAction(
  _previous: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      code: "UNAUTHENTICATED",
      error: bookingErrorMessage({ error: "UNAUTHENTICATED" }),
    };
  }

  const parsed = bookingInputSchema.safeParse({
    eventId: formData.get("eventId"),
    quantity: formData.get("quantity"),
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    const code: BookingErrorCode =
      field === "quantity" ? "INVALID_QUANTITY" : "EVENT_NOT_FOUND";
    return { code, error: bookingErrorMessage({ error: code }) };
  }

  const result = await createBooking(db, {
    userId: user.id,
    eventId: parsed.data.eventId,
    quantity: parsed.data.quantity,
  });

  if (!result.ok) {
    // Refresh cached event pages so the user sees current availability.
    if (STALE_AVAILABILITY.includes(result.error)) updateTag(EVENTS_CACHE_TAG);
    return { code: result.error, error: bookingErrorMessage(result) };
  }

  // Tickets were sold: refresh cached availability on every event page.
  updateTag(EVENTS_CACHE_TAG);
  redirect(`/bookings/${result.booking.id}?new=1`);
}

export type CancelFormState = { error?: string };

/**
 * Cancels one of the signed-in user's bookings. The booking id comes from the
 * form, but ownership, status and the event start time are all checked on the
 * server by the cancellation service, inside its transaction.
 */
export async function cancelBookingAction(
  _previous: CancelFormState,
  formData: FormData,
): Promise<CancelFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again to manage your bookings." };

  const bookingId = formData.get("bookingId");
  if (typeof bookingId !== "string" || !isValidId(bookingId)) {
    return { error: cancelErrorMessage("BOOKING_NOT_FOUND") };
  }

  const result = await cancelBooking(db, { userId: user.id, bookingId });
  if (!result.ok) return { error: cancelErrorMessage(result.error) };

  // Tickets were returned: refresh cached availability on event pages.
  updateTag(EVENTS_CACHE_TAG);
  const tab = parseDashboardTab(formData.get("tab"));
  redirect(`/dashboard?tab=${tab}&cancelled=${result.booking.reference}`);
}
