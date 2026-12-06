/**
 * Event times are stored as the venue's local wall-clock time (saved as UTC),
 * so they are always formatted in UTC. This keeps server and browser output
 * identical and shows the time an attendee would see on their ticket.
 */
const EVENT_TIME_ZONE = "UTC";
const LOCALE = "en-US";

const currency = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "USD",
});

const shortDate = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: EVENT_TIME_ZONE,
});

const longDate = new Intl.DateTimeFormat(LOCALE, {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: EVENT_TIME_ZONE,
});

const time = new Intl.DateTimeFormat(LOCALE, {
  hour: "numeric",
  minute: "2-digit",
  timeZone: EVENT_TIME_ZONE,
});

/** Formats a price in cents, e.g. 3500 → "$35.00", 0 → "Free". */
export function formatPrice(cents: number): string {
  return cents === 0 ? "Free" : currency.format(cents / 100);
}

/** Formats an amount in cents, always as currency, e.g. 0 → "$0.00". */
export function formatAmount(cents: number): string {
  return currency.format(cents / 100);
}

/** e.g. "Sat, Dec 19" */
export function formatShortDate(date: Date): string {
  return shortDate.format(date);
}

/** e.g. "Saturday, December 19, 2026" */
export function formatLongDate(date: Date): string {
  return longDate.format(date);
}

/** e.g. "9:00 PM" */
export function formatTime(date: Date): string {
  return time.format(date);
}
