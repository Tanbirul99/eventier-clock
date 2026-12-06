import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { canCancelBooking, cancelErrorMessage } from "@/lib/bookings/cancel";
import { groupBookings, parseDashboardTab } from "@/lib/bookings/dashboard";
import { profileSchema } from "@/lib/auth/validation";

const now = new Date("2026-12-10T12:00:00Z");
const day = 24 * 60 * 60 * 1000;

function booking(
  id: string,
  status: "CONFIRMED" | "CANCELLED",
  startsInDays: number,
  bookedDaysAgo: number,
) {
  return {
    id,
    status,
    createdAt: new Date(now.getTime() - bookedDaysAgo * day),
    event: { startsAt: new Date(now.getTime() + startsInDays * day) },
  };
}

describe("parseDashboardTab", () => {
  it("accepts known tabs and defaults to upcoming", () => {
    assert.equal(parseDashboardTab("past"), "past");
    assert.equal(parseDashboardTab("history"), "history");
    assert.equal(parseDashboardTab(["history", "past"]), "history");
    assert.equal(parseDashboardTab(undefined), "upcoming");
    assert.equal(parseDashboardTab("admin"), "upcoming");
    assert.equal(parseDashboardTab("PAST"), "upcoming");
  });
});

describe("groupBookings", () => {
  const bookings = [
    booking("soon", "CONFIRMED", 2, 5),
    booking("later", "CONFIRMED", 20, 1),
    booking("cancelled-upcoming", "CANCELLED", 5, 3),
    booking("attended", "CONFIRMED", -3, 30),
    booking("long-ago", "CONFIRMED", -40, 60),
    booking("cancelled-past", "CANCELLED", -10, 20),
  ];
  const groups = groupBookings(bookings, now);
  const ids = (list: { id: string }[]) => list.map((b) => b.id);

  it("puts confirmed bookings for future events in upcoming, soonest first", () => {
    assert.deepEqual(ids(groups.upcoming), ["soon", "later"]);
  });

  it("puts confirmed bookings for started events in past, most recent first", () => {
    assert.deepEqual(ids(groups.past), ["attended", "long-ago"]);
  });

  it("keeps cancelled bookings out of upcoming and past", () => {
    const active = [...groups.upcoming, ...groups.past].map((b) => b.status);
    assert.ok(active.every((status) => status === "CONFIRMED"));
  });

  it("lists every booking in history, newest booking first", () => {
    assert.deepEqual(ids(groups.history), [
      "later",
      "cancelled-upcoming",
      "soon",
      "cancelled-past",
      "attended",
      "long-ago",
    ]);
  });

  it("treats an event starting right now as past", () => {
    const startingNow = groupBookings([booking("now", "CONFIRMED", 0, 1)], now);
    assert.deepEqual(ids(startingNow.past), ["now"]);
    assert.deepEqual(ids(startingNow.upcoming), []);
  });
});

describe("canCancelBooking", () => {
  it("allows confirmed bookings for events that haven't started", () => {
    assert.equal(canCancelBooking(booking("a", "CONFIRMED", 1, 1), now), true);
  });

  it("refuses cancelled bookings and started events", () => {
    assert.equal(canCancelBooking(booking("b", "CANCELLED", 1, 1), now), false);
    assert.equal(
      canCancelBooking(booking("c", "CONFIRMED", -1, 1), now),
      false,
    );
    assert.equal(canCancelBooking(booking("d", "CONFIRMED", 0, 1), now), false);
  });
});

describe("cancelErrorMessage", () => {
  it("never mentions internal details", () => {
    for (const code of [
      "BOOKING_NOT_FOUND",
      "ALREADY_CANCELLED",
      "EVENT_STARTED",
      "TRANSACTION_FAILED",
    ] as const) {
      assert.doesNotMatch(
        cancelErrorMessage(code),
        /prisma|sql|P20|constraint/i,
      );
    }
  });
});

describe("profileSchema", () => {
  it("trims and accepts a valid name", () => {
    assert.deepEqual(profileSchema.parse({ name: "  Ada Lovelace " }), {
      name: "Ada Lovelace",
    });
  });

  it("rejects short, long and missing names", () => {
    for (const name of ["", " A ", "x".repeat(61), undefined]) {
      assert.equal(profileSchema.safeParse({ name }).success, false);
    }
  });

  it("rejects attempts to change other fields", () => {
    for (const extra of [{ role: "ADMIN" }, { email: "x@example.com" }]) {
      assert.equal(
        profileSchema.safeParse({ name: "Valid Name", ...extra }).success,
        false,
      );
    }
  });
});
