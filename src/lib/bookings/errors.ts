import { MAX_TICKETS_PER_BOOKING } from "@/lib/bookings/rules";

/** Every way a booking can fail. Internal database errors are never shown. */
export type BookingErrorCode =
  | "UNAUTHENTICATED"
  | "INVALID_INPUT"
  | "INVALID_QUANTITY"
  | "EVENT_NOT_FOUND"
  | "EVENT_NOT_PUBLISHED"
  | "EVENT_STARTED"
  | "SOLD_OUT"
  | "INSUFFICIENT_TICKETS"
  | "REFERENCE_CONFLICT"
  | "TRANSACTION_FAILED";

export type BookingFailure = {
  ok: false;
  error: BookingErrorCode;
  /** Set for INSUFFICIENT_TICKETS: how many tickets are still available. */
  ticketsLeft?: number;
};

/** A short, user-friendly message for each failure. */
export function bookingErrorMessage({
  error,
  ticketsLeft,
}: Omit<BookingFailure, "ok">): string {
  switch (error) {
    case "UNAUTHENTICATED":
      return "Please log in to book tickets.";
    case "INVALID_INPUT":
    case "INVALID_QUANTITY":
      return `Choose between 1 and ${MAX_TICKETS_PER_BOOKING} tickets.`;
    case "EVENT_NOT_FOUND":
      return "This event could not be found.";
    case "EVENT_NOT_PUBLISHED":
      return "This event is not open for booking.";
    case "EVENT_STARTED":
      return "This event has already started, so tickets are no longer available.";
    case "SOLD_OUT":
      return "Sorry, this event is sold out.";
    case "INSUFFICIENT_TICKETS":
      return ticketsLeft === 1
        ? "Only 1 ticket is left. Please choose a smaller quantity."
        : `Only ${ticketsLeft ?? "a few"} tickets are left. Please choose a smaller quantity.`;
    case "REFERENCE_CONFLICT":
    case "TRANSACTION_FAILED":
      return "We couldn't complete your booking. No tickets were reserved. Please try again.";
  }
}
