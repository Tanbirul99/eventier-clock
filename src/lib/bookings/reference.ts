import { randomInt } from "node:crypto";

/**
 * Booking references look like "EVC-8F3K2Q": easy to read out loud and type.
 * Letters and digits that are easy to confuse (0/O, 1/I) are left out.
 */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const LENGTH = 6;

export const BOOKING_REFERENCE_PATTERN = /^EVC-[A-HJ-NP-Z2-9]{6}$/;

/**
 * A random booking reference (32^6, about one billion combinations), using a
 * cryptographically secure generator. Uniqueness is still enforced by the
 * database; the booking service retries with a new reference on a clash.
 */
export function generateBookingReference(
  random: (max: number) => number = randomInt,
): string {
  let code = "";
  for (let i = 0; i < LENGTH; i++) code += ALPHABET[random(ALPHABET.length)];
  return `EVC-${code}`;
}
