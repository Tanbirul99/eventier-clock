import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bookingErrorMessage } from "@/lib/bookings/errors";
import {
  BOOKING_REFERENCE_PATTERN,
  generateBookingReference,
} from "@/lib/bookings/reference";
import {
  calculateBookingTotal,
  isValidTicketQuantity,
  MAX_TICKETS_PER_BOOKING,
  maxTicketsPerBooking,
} from "@/lib/bookings/rules";
import { bookingInputSchema } from "@/lib/bookings/validation";

describe("maxTicketsPerBooking", () => {
  it("is the smaller of 10 and the tickets left", () => {
    assert.equal(MAX_TICKETS_PER_BOOKING, 10);
    assert.equal(maxTicketsPerBooking(250), 10);
    assert.equal(maxTicketsPerBooking(10), 10);
    assert.equal(maxTicketsPerBooking(3), 3);
    assert.equal(maxTicketsPerBooking(0), 0);
    assert.equal(maxTicketsPerBooking(-2), 0);
  });
});

describe("isValidTicketQuantity", () => {
  it("accepts whole numbers from 1 to 10 only", () => {
    for (const q of [1, 5, 10]) assert.equal(isValidTicketQuantity(q), true);
    for (const q of [0, -1, 11, 2.5, Number.NaN, Infinity]) {
      assert.equal(isValidTicketQuantity(q), false, String(q));
    }
  });
});

describe("calculateBookingTotal", () => {
  it("multiplies the unit price in cents", () => {
    assert.equal(calculateBookingTotal(2500, 3), 7500);
    assert.equal(calculateBookingTotal(0, 4), 0);
    assert.equal(calculateBookingTotal(1999, 10), 19990);
  });

  it("refuses invalid prices and quantities", () => {
    assert.throws(() => calculateBookingTotal(-1, 1), RangeError);
    assert.throws(() => calculateBookingTotal(10.5, 1), RangeError);
    assert.throws(() => calculateBookingTotal(100, 0), RangeError);
    assert.throws(() => calculateBookingTotal(100, 11), RangeError);
  });
});

describe("generateBookingReference", () => {
  it("looks like EVC-XXXXXX without confusing characters", () => {
    for (let i = 0; i < 500; i++) {
      const reference = generateBookingReference();
      assert.match(reference, BOOKING_REFERENCE_PATTERN);
      assert.doesNotMatch(reference.slice(4), /[01IO]/);
    }
  });

  it("is effectively unique", () => {
    const seen = new Set(
      Array.from({ length: 5000 }, () => generateBookingReference()),
    );
    assert.equal(seen.size, 5000);
  });

  it("uses the random source it is given", () => {
    assert.equal(
      generateBookingReference(() => 0),
      "EVC-AAAAAA",
    );
  });
});

describe("bookingInputSchema", () => {
  const eventId = "cmabc123def456";

  it("accepts a valid event id and quantity from form data", () => {
    assert.deepEqual(bookingInputSchema.parse({ eventId, quantity: "4" }), {
      eventId,
      quantity: 4,
    });
  });

  it("rejects bad quantities", () => {
    for (const quantity of ["0", "11", "2.5", "abc", "", null, "-3"]) {
      const result = bookingInputSchema.safeParse({ eventId, quantity });
      assert.equal(result.success, false, String(quantity));
    }
  });

  it("rejects malformed event ids", () => {
    for (const id of ["", "../etc", "ABC DEF", "x".repeat(41), null]) {
      const result = bookingInputSchema.safeParse({ eventId: id, quantity: 1 });
      assert.equal(result.success, false, String(id));
    }
  });

  it("ignores client-sent prices and totals", () => {
    const parsed = bookingInputSchema.parse({
      eventId,
      quantity: "2",
      unitPriceCents: "1",
      totalPriceCents: "1",
    });
    assert.deepEqual(Object.keys(parsed).sort(), ["eventId", "quantity"]);
  });
});

describe("bookingErrorMessage", () => {
  it("explains how many tickets are left", () => {
    assert.match(
      bookingErrorMessage({ error: "INSUFFICIENT_TICKETS", ticketsLeft: 2 }),
      /Only 2 tickets are left/,
    );
    assert.match(
      bookingErrorMessage({ error: "INSUFFICIENT_TICKETS", ticketsLeft: 1 }),
      /Only 1 ticket is left/,
    );
  });

  it("never exposes internal details for unexpected failures", () => {
    const message = bookingErrorMessage({ error: "TRANSACTION_FAILED" });
    assert.doesNotMatch(message, /prisma|sql|constraint|P20/i);
    assert.match(message, /No tickets were reserved/);
  });
});
