type TicketCounts = { capacity: number; ticketsSold: number };

/** Tickets still available: capacity minus tickets sold, never negative. */
export function getTicketsLeft({
  capacity,
  ticketsSold,
}: TicketCounts): number {
  return Math.max(capacity - ticketsSold, 0);
}

export function isSoldOut(event: TicketCounts): boolean {
  return getTicketsLeft(event) === 0;
}

/** True when 10 or fewer tickets (or under 10% of capacity) remain. */
export function isSellingFast(event: TicketCounts): boolean {
  const left = getTicketsLeft(event);
  return left > 0 && (left <= 10 || left / event.capacity < 0.1);
}

export type EventAvailability =
  "past" | "sold-out" | "selling-fast" | "available";

export function getEventAvailability(
  event: TicketCounts & { isPast: boolean },
): EventAvailability {
  if (event.isPast) return "past";
  if (isSoldOut(event)) return "sold-out";
  if (isSellingFast(event)) return "selling-fast";
  return "available";
}
