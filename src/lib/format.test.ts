import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  formatLongDate,
  formatPrice,
  formatShortDate,
  formatTime,
} from "@/lib/format";

describe("formatPrice", () => {
  it("shows free events as Free", () => {
    assert.equal(formatPrice(0), "Free");
  });

  it("formats cents as US dollars", () => {
    assert.equal(formatPrice(3500), "$35.00");
    assert.equal(formatPrice(14900), "$149.00");
    assert.equal(formatPrice(1999), "$19.99");
  });
});

describe("date formatting", () => {
  // Stored as venue-local wall-clock time in UTC: 9 PM on Dec 19, 2026.
  const date = new Date("2026-12-19T21:00:00.000Z");

  it("formats dates and times in the event's wall-clock time", () => {
    assert.equal(formatShortDate(date), "Sat, Dec 19");
    assert.equal(formatLongDate(date), "Saturday, December 19, 2026");
    assert.equal(formatTime(date), "9:00 PM");
  });
});
