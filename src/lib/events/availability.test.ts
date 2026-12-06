import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getEventAvailability,
  getTicketsLeft,
  isSellingFast,
  isSoldOut,
} from "@/lib/events/availability";

describe("getTicketsLeft", () => {
  it("is capacity minus tickets sold", () => {
    assert.equal(getTicketsLeft({ capacity: 120, ticketsSold: 2 }), 118);
  });

  it("never goes below zero", () => {
    assert.equal(getTicketsLeft({ capacity: 10, ticketsSold: 12 }), 0);
  });
});

describe("isSoldOut / isSellingFast", () => {
  it("detects sold-out events", () => {
    assert.equal(isSoldOut({ capacity: 50, ticketsSold: 50 }), true);
    assert.equal(isSoldOut({ capacity: 50, ticketsSold: 49 }), false);
  });

  it("flags events with 10 or fewer tickets left", () => {
    assert.equal(isSellingFast({ capacity: 30, ticketsSold: 20 }), true);
    assert.equal(isSellingFast({ capacity: 30, ticketsSold: 19 }), false);
  });

  it("flags events with under 10% of capacity left", () => {
    assert.equal(isSellingFast({ capacity: 500, ticketsSold: 460 }), true);
    assert.equal(isSellingFast({ capacity: 500, ticketsSold: 400 }), false);
  });

  it("does not flag sold-out events as selling fast", () => {
    assert.equal(isSellingFast({ capacity: 30, ticketsSold: 30 }), false);
  });
});

describe("getEventAvailability", () => {
  const base = { capacity: 100, ticketsSold: 0, isPast: false };

  it("prefers past over every other state", () => {
    assert.equal(
      getEventAvailability({ ...base, ticketsSold: 100, isPast: true }),
      "past",
    );
  });

  it("returns sold-out, selling-fast or available", () => {
    assert.equal(
      getEventAvailability({ ...base, ticketsSold: 100 }),
      "sold-out",
    );
    assert.equal(
      getEventAvailability({ ...base, ticketsSold: 95 }),
      "selling-fast",
    );
    assert.equal(getEventAvailability(base), "available");
  });
});
