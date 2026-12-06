/**
 * Pure booking rules, shared by the booking form (client) and the booking
 * service (server). The server always re-applies them: nothing the browser
 * sends is trusted.
 */

/** The most tickets a single booking may contain. */
export const MAX_TICKETS_PER_BOOKING = 10;

/** Largest quantity selectable right now: the smaller of 10 or tickets left. */
export function maxTicketsPerBooking(ticketsLeft: number): number {
  return Math.max(
    0,
    Math.min(MAX_TICKETS_PER_BOOKING, Math.floor(ticketsLeft)),
  );
}

export function isValidTicketQuantity(quantity: number): boolean {
  return (
    Number.isInteger(quantity) &&
    quantity >= 1 &&
    quantity <= MAX_TICKETS_PER_BOOKING
  );
}

/** Total booking value in cents. Prices are integers, so this is exact. */
export function calculateBookingTotal(
  unitPriceCents: number,
  quantity: number,
): number {
  if (!Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
    throw new RangeError("Unit price must be a non-negative integer.");
  }
  if (!isValidTicketQuantity(quantity)) {
    throw new RangeError("Invalid ticket quantity.");
  }
  return unitPriceCents * quantity;
}
