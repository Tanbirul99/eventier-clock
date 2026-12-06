/**
 * Integration tests for admin event management and statistics against a real
 * PostgreSQL database.
 *
 * Run with: npm run test:integration (see bookings/service.integration.ts for
 * setup). It deletes all users, events and bookings in the TEST_DATABASE_URL
 * database.
 */
import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import type { EventFormInput } from "@/lib/admin/event-form";
import {
  changeEventStatus,
  createEvent,
  deleteEvent,
  setEventFeatured,
  updateEvent,
} from "@/lib/admin/events-service";
import { getBookingStats, getEventBookingTotals } from "@/lib/admin/stats";
import { cancelBooking } from "@/lib/bookings/cancel";
import { createBooking } from "@/lib/bookings/service";

const url = process.env.TEST_DATABASE_URL;
const unsafe =
  !url ||
  url === process.env.DATABASE_URL ||
  url === process.env.DIRECT_URL ||
  !/test/i.test(new URL(url).pathname);

const DAY = 24 * 60 * 60 * 1000;

function input(overrides: Partial<EventFormInput> = {}): EventFormInput {
  return {
    title: "Summer Jazz Night",
    description: "An evening of live jazz under the stars.",
    category: "MUSIC",
    venue: "Riverside Hall",
    city: "Lisbon",
    startsAt: new Date(Date.now() + 30 * DAY),
    priceCents: 2500,
    capacity: 50,
    imageUrl: "/images/events/music.svg",
    isFeatured: false,
    ...overrides,
  };
}

describe(
  "admin event management (PostgreSQL)",
  {
    skip: unsafe
      ? "Set TEST_DATABASE_URL to a disposable *test* database (not DATABASE_URL)"
      : false,
    // Shares the database with the other integration files.
    concurrency: false,
  },
  () => {
    let db: PrismaClient;
    let userA: string;
    let userB: string;

    async function created(overrides: Partial<EventFormInput> = {}) {
      const result = await createEvent(db, input(overrides));
      assert.equal(result.ok, true, "setup createEvent failed");
      if (!result.ok) throw new Error("unreachable");
      return result.value;
    }

    async function published(overrides: Partial<EventFormInput> = {}) {
      const event = await created(overrides);
      const result = await changeEventStatus(db, event.id, "publish");
      assert.equal(result.ok, true, "setup publish failed");
      return event;
    }

    async function book(eventId: string, quantity: number, userId = userA) {
      const result = await createBooking(db, { userId, eventId, quantity });
      assert.equal(result.ok, true, "setup booking failed");
      if (!result.ok) throw new Error("unreachable");
      return result.booking;
    }

    function getEvent(id: string) {
      return db.event.findUniqueOrThrow({ where: { id } });
    }

    before(async () => {
      db = new PrismaClient({
        adapter: new PrismaPg({ connectionString: url, max: 20 }),
      });
      await db.$executeRaw`TRUNCATE "bookings", "events", "users" CASCADE`;
      const [a, b] = await Promise.all([
        db.user.create({
          data: { name: "Ada", email: "ada@test.local", passwordHash: "x" },
        }),
        db.user.create({
          data: { name: "Ben", email: "ben@test.local", passwordHash: "x" },
        }),
      ]);
      userA = a.id;
      userB = b.id;
    });

    beforeEach(async () => {
      await db.$executeRaw`TRUNCATE "bookings", "events" CASCADE`;
    });

    after(async () => {
      if (!db) return;
      await db.$executeRaw`TRUNCATE "bookings", "events", "users" CASCADE`;
      await db.$disconnect();
    });

    describe("createEvent", () => {
      it("creates a draft with integer cents and a slug from the title", async () => {
        const { id, slug } = await created({ priceCents: 1999 });
        const event = await getEvent(id);
        assert.equal(slug, "summer-jazz-night");
        assert.equal(event.status, "DRAFT");
        assert.equal(event.priceCents, 1999);
        assert.equal(event.ticketsSold, 0);
      });

      it("keeps slugs unique for repeated titles", async () => {
        const slugs = [];
        for (let i = 0; i < 3; i++) slugs.push((await created()).slug);
        assert.deepEqual(slugs, [
          "summer-jazz-night",
          "summer-jazz-night-2",
          "summer-jazz-night-3",
        ]);
      });

      it("keeps slugs unique when created at the same moment", async () => {
        const results = await Promise.all(
          Array.from({ length: 8 }, () => createEvent(db, input())),
        );
        assert.ok(results.every((r) => r.ok));
        const slugs = await db.event.findMany({ select: { slug: true } });
        assert.equal(new Set(slugs.map((s) => s.slug)).size, 8);
      });

      it("refuses a date in the past", async () => {
        const result = await createEvent(
          db,
          input({ startsAt: new Date(Date.now() - DAY) }),
        );
        assert.deepEqual(result, { ok: false, error: "START_IN_PAST" });
        assert.equal(await db.event.count(), 0);
      });
    });

    describe("updateEvent", () => {
      it("updates details and regenerates the slug while a draft", async () => {
        const { id } = await created();
        await created({ title: "Winter Gala" });
        const result = await updateEvent(
          db,
          id,
          input({ title: "Winter Gala", priceCents: 4000, capacity: 80 }),
        );
        assert.deepEqual(result, {
          ok: true,
          value: { id, slug: "winter-gala-2" },
        });
        const event = await getEvent(id);
        assert.equal(event.title, "Winter Gala");
        assert.equal(event.priceCents, 4000);
        assert.equal(event.capacity, 80);
      });

      it("keeps the slug of a published event", async () => {
        const { id, slug } = await published();
        const result = await updateEvent(db, id, input({ title: "Renamed" }));
        assert.equal(result.ok && result.value.slug, slug);
        assert.equal((await getEvent(id)).slug, slug);
      });

      it("refuses capacity below tickets sold", async () => {
        const { id } = await published({ capacity: 10 });
        await book(id, 4);
        await book(id, 3, userB);

        const tooLow = await updateEvent(db, id, input({ capacity: 6 }));
        assert.deepEqual(tooLow, {
          ok: false,
          error: "CAPACITY_BELOW_SOLD",
          ticketsSold: 7,
        });
        assert.equal((await getEvent(id)).capacity, 10);

        const exact = await updateEvent(db, id, input({ capacity: 7 }));
        assert.equal(exact.ok, true);
        assert.equal((await getEvent(id)).capacity, 7);
      });

      it("never ends below tickets sold when bookings race a capacity cut", async () => {
        const { id } = await published({ capacity: 40 });
        await Promise.all([
          ...Array.from({ length: 20 }, () =>
            createBooking(db, { userId: userA, eventId: id, quantity: 2 }),
          ),
          updateEvent(db, id, input({ capacity: 10 })),
        ]);
        const event = await getEvent(id);
        const sold = await db.booking.aggregate({
          where: { eventId: id, status: "CONFIRMED" },
          _sum: { quantity: true },
        });
        assert.ok(event.ticketsSold <= event.capacity);
        assert.equal(event.ticketsSold, sold._sum.quantity ?? 0);
      });

      it("allows keeping a past date but refuses moving to one", async () => {
        const { id } = await created();
        const pastDate = new Date(Date.now() - DAY);
        await db.event.update({ where: { id }, data: { startsAt: pastDate } });

        const same = await updateEvent(db, id, input({ startsAt: pastDate }));
        assert.equal(same.ok, true);

        const moved = await updateEvent(
          db,
          id,
          input({ startsAt: new Date(Date.now() - 2 * DAY) }),
        );
        assert.deepEqual(moved, { ok: false, error: "START_IN_PAST" });
      });

      it("refuses editing cancelled or missing events", async () => {
        const { id } = await created();
        await changeEventStatus(db, id, "cancel");
        assert.deepEqual(await updateEvent(db, id, input()), {
          ok: false,
          error: "NOT_EDITABLE",
        });
        assert.deepEqual(await updateEvent(db, "missing", input()), {
          ok: false,
          error: "NOT_FOUND",
        });
      });
    });

    describe("changeEventStatus", () => {
      it("publishes, unpublishes and republishes", async () => {
        const { id } = await created();
        assert.deepEqual(await changeEventStatus(db, id, "publish"), {
          ok: true,
          value: { status: "PUBLISHED", cancelledBookings: 0 },
        });
        assert.equal((await changeEventStatus(db, id, "unpublish")).ok, true);
        assert.equal((await getEvent(id)).status, "DRAFT");
        assert.equal((await changeEventStatus(db, id, "publish")).ok, true);
        assert.equal((await getEvent(id)).status, "PUBLISHED");
      });

      it("refuses invalid transitions", async () => {
        const { id } = await created();
        assert.deepEqual(await changeEventStatus(db, id, "unpublish"), {
          ok: false,
          error: "INVALID_TRANSITION",
        });
        await changeEventStatus(db, id, "cancel");
        for (const action of ["publish", "unpublish", "cancel"] as const) {
          assert.deepEqual(await changeEventStatus(db, id, action), {
            ok: false,
            error: "INVALID_TRANSITION",
          });
        }
        assert.equal((await getEvent(id)).status, "CANCELLED");
      });

      it("refuses publishing an event that has started", async () => {
        const { id } = await created();
        await db.event.update({
          where: { id },
          data: { startsAt: new Date(Date.now() - DAY) },
        });
        assert.deepEqual(await changeEventStatus(db, id, "publish"), {
          ok: false,
          error: "EVENT_STARTED",
        });
      });

      it("applies a status change only once when repeated at the same moment", async () => {
        const draft = await created();
        const publishes = await Promise.all(
          Array.from({ length: 6 }, () =>
            changeEventStatus(db, draft.id, "publish"),
          ),
        );
        assert.equal(publishes.filter((r) => r.ok).length, 1);
        assert.ok(
          publishes.every((r) => r.ok || r.error === "INVALID_TRANSITION"),
        );

        const { id } = await published();
        await book(id, 2);
        const cancels = await Promise.all(
          Array.from({ length: 6 }, () => changeEventStatus(db, id, "cancel")),
        );
        const winners = cancels.filter((r) => r.ok);
        assert.equal(winners.length, 1);
        assert.deepEqual(winners[0], {
          ok: true,
          value: { status: "CANCELLED", cancelledBookings: 1 },
        });
        assert.equal((await getEvent(id)).ticketsSold, 0);
      });

      it("cancelling cancels confirmed bookings and releases tickets", async () => {
        const { id } = await published({ capacity: 20, isFeatured: true });
        await book(id, 3);
        const second = await book(id, 2, userB);
        const already = await book(id, 1);
        await cancelBooking(db, { userId: userA, bookingId: already.id });

        const result = await changeEventStatus(db, id, "cancel");
        assert.deepEqual(result, {
          ok: true,
          value: { status: "CANCELLED", cancelledBookings: 2 },
        });
        const event = await getEvent(id);
        assert.equal(event.status, "CANCELLED");
        assert.equal(event.ticketsSold, 0);
        assert.equal(event.isFeatured, false);
        const statuses = await db.booking.groupBy({
          by: ["status"],
          where: { eventId: id },
          _count: { _all: true },
        });
        assert.deepEqual(
          statuses.map((s) => [s.status, s._count._all]),
          [["CANCELLED", 3]],
        );
        // The user's cancelled booking still belongs to them.
        const kept = await db.booking.findUniqueOrThrow({
          where: { id: second.id },
        });
        assert.equal(kept.userId, userB);
      });

      it("leaves no confirmed booking behind when bookings race a cancel", async () => {
        const { id } = await published({ capacity: 100 });
        await Promise.all([
          ...Array.from({ length: 15 }, () =>
            createBooking(db, { userId: userA, eventId: id, quantity: 1 }),
          ),
          changeEventStatus(db, id, "cancel"),
        ]);
        const event = await getEvent(id);
        assert.equal(event.status, "CANCELLED");
        assert.equal(event.ticketsSold, 0);
        assert.equal(
          await db.booking.count({
            where: { eventId: id, status: "CONFIRMED" },
          }),
          0,
        );
      });
    });

    describe("bookability", () => {
      it("draft, unpublished and cancelled events can't be booked", async () => {
        const draft = await created();
        assert.deepEqual(
          await createBooking(db, {
            userId: userA,
            eventId: draft.id,
            quantity: 1,
          }),
          { ok: false, error: "EVENT_NOT_PUBLISHED" },
        );

        const unpublished = await published();
        await changeEventStatus(db, unpublished.id, "unpublish");
        const r2 = await createBooking(db, {
          userId: userA,
          eventId: unpublished.id,
          quantity: 1,
        });
        assert.equal(r2.ok, false);

        const cancelled = await published();
        await changeEventStatus(db, cancelled.id, "cancel");
        const r3 = await createBooking(db, {
          userId: userA,
          eventId: cancelled.id,
          quantity: 1,
        });
        assert.equal(r3.ok, false);
        assert.equal(await db.booking.count(), 0);
      });

      it("published events still book normally", async () => {
        const { id } = await published({ capacity: 5, priceCents: 1250 });
        const booking = await book(id, 2);
        assert.equal(booking.totalPriceCents, 2500);
        assert.equal((await getEvent(id)).ticketsSold, 2);
      });
    });

    describe("setEventFeatured", () => {
      it("toggles featured, but not for cancelled events", async () => {
        const { id } = await created();
        assert.deepEqual(await setEventFeatured(db, id, true), {
          ok: true,
          value: { isFeatured: true },
        });
        assert.equal((await getEvent(id)).isFeatured, true);
        await setEventFeatured(db, id, false);
        assert.equal((await getEvent(id)).isFeatured, false);

        await changeEventStatus(db, id, "cancel");
        assert.deepEqual(await setEventFeatured(db, id, true), {
          ok: false,
          error: "NOT_EDITABLE",
        });
        assert.deepEqual(await setEventFeatured(db, "missing", true), {
          ok: false,
          error: "NOT_FOUND",
        });
      });
    });

    describe("deleteEvent", () => {
      it("deletes an event without bookings", async () => {
        const { id } = await created();
        assert.deepEqual(await deleteEvent(db, id), {
          ok: true,
          value: { id },
        });
        assert.equal(await db.event.count({ where: { id } }), 0);
      });

      it("refuses events with bookings, even cancelled ones", async () => {
        const { id } = await published();
        const booking = await book(id, 1);
        assert.deepEqual(await deleteEvent(db, id), {
          ok: false,
          error: "HAS_BOOKINGS",
        });
        await cancelBooking(db, { userId: userA, bookingId: booking.id });
        await changeEventStatus(db, id, "cancel");
        assert.deepEqual(await deleteEvent(db, id), {
          ok: false,
          error: "HAS_BOOKINGS",
        });
        assert.equal(await db.event.count({ where: { id } }), 1);
        assert.equal(await db.booking.count({ where: { eventId: id } }), 1);
      });

      it("is backed by the foreign key", async () => {
        const { id } = await published();
        await book(id, 1);
        await assert.rejects(db.event.delete({ where: { id } }));
      });
    });

    describe("statistics", () => {
      it("is all zeros for an empty database", async () => {
        assert.deepEqual(await getBookingStats(db), {
          totalEvents: 0,
          publishedEvents: 0,
          confirmedBookings: 0,
          ticketsSold: 0,
          bookingValueCents: 0,
        });
      });

      it("matches the records and excludes cancelled bookings", async () => {
        const jazz = await published({ priceCents: 2500, capacity: 100 });
        const tech = await published({ title: "Tech Talk", priceCents: 1000 });
        await created({ title: "Draft Only" });
        const gone = await published({ title: "Called Off", priceCents: 5000 });

        await book(jazz.id, 2); // 5000
        await book(jazz.id, 3, userB); // 7500
        const cancelled = await book(jazz.id, 4); // 10000, cancelled below
        await book(tech.id, 1); // 1000
        await book(gone.id, 2); // 10000, cancelled with the event
        await cancelBooking(db, { userId: userA, bookingId: cancelled.id });
        await changeEventStatus(db, gone.id, "cancel");

        const stats = await getBookingStats(db);
        assert.deepEqual(stats, {
          totalEvents: 4,
          publishedEvents: 2,
          confirmedBookings: 3,
          ticketsSold: 6,
          bookingValueCents: 13500,
        });

        // Cross-check against the raw rows.
        const confirmed = await db.booking.findMany({
          where: { status: "CONFIRMED" },
        });
        assert.equal(confirmed.length, stats.confirmedBookings);
        assert.equal(
          confirmed.reduce((sum, b) => sum + b.quantity, 0),
          stats.ticketsSold,
        );
        assert.equal(
          confirmed.reduce((sum, b) => sum + b.totalPriceCents, 0),
          stats.bookingValueCents,
        );
        const events = await db.event.findMany();
        assert.equal(
          events.reduce((sum, e) => sum + e.ticketsSold, 0),
          stats.ticketsSold,
        );

        const perEvent = await getEventBookingTotals(db, [
          jazz.id,
          tech.id,
          gone.id,
        ]);
        assert.deepEqual(perEvent.get(jazz.id), {
          confirmedBookings: 2,
          bookingValueCents: 12500,
        });
        assert.deepEqual(perEvent.get(tech.id), {
          confirmedBookings: 1,
          bookingValueCents: 1000,
        });
        assert.equal(perEvent.has(gone.id), false);
        assert.equal((await getEventBookingTotals(db, [])).size, 0);
      });
    });
  },
);
