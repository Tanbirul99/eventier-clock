/**
 * Integration tests for the booking service against a real PostgreSQL
 * database, including concurrent bookings.
 *
 * Run with: npm run test:integration
 * Needs TEST_DATABASE_URL pointing at a disposable database whose name
 * contains "test", with migrations applied (npm run test:db:prepare).
 * It deletes all users, events and bookings in that database.
 */
import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, beforeEach, describe, it } from "node:test";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import { BOOKING_REFERENCE_PATTERN } from "@/lib/bookings/reference";
import { createBooking } from "@/lib/bookings/service";

const url = process.env.TEST_DATABASE_URL;
const unsafe =
  !url ||
  url === process.env.DATABASE_URL ||
  url === process.env.DIRECT_URL ||
  !/test/i.test(new URL(url).pathname);

const HOUR = 60 * 60 * 1000;

describe(
  "booking service (PostgreSQL)",
  {
    skip: unsafe
      ? "Set TEST_DATABASE_URL to a disposable *test* database (not DATABASE_URL)"
      : false,
  },
  () => {
    let db: PrismaClient;
    let userId: string;
    let otherUserId: string;

    async function makeEvent(
      overrides: Partial<{
        capacity: number;
        ticketsSold: number;
        priceCents: number;
        status: "DRAFT" | "PUBLISHED" | "CANCELLED";
        startsAt: Date;
      }> = {},
    ) {
      const n = Math.random().toString(36).slice(2, 10);
      return db.event.create({
        data: {
          slug: `test-event-${n}`,
          title: `Test event ${n}`,
          description: "Integration test event",
          category: "MUSIC",
          venue: "Test Hall",
          city: "Testville",
          startsAt: new Date(Date.now() + 48 * HOUR),
          priceCents: 2500,
          capacity: 5,
          imageUrl: "/images/events/music.svg",
          status: "PUBLISHED",
          ...overrides,
        },
      });
    }

    async function ticketsSold(eventId: string) {
      const event = await db.event.findUniqueOrThrow({
        where: { id: eventId },
        select: { ticketsSold: true },
      });
      return event.ticketsSold;
    }

    async function bookedQuantity(eventId: string) {
      const sum = await db.booking.aggregate({
        where: { eventId },
        _sum: { quantity: true },
      });
      return sum._sum.quantity ?? 0;
    }

    before(async () => {
      // A real connection pool, so concurrent bookings really run in parallel.
      db = new PrismaClient({
        adapter: new PrismaPg({ connectionString: url, max: 20 }),
      });
      await db.$executeRaw`TRUNCATE "bookings", "events", "users" CASCADE`;
      const [user, other] = await Promise.all([
        db.user.create({
          data: {
            name: "Booker",
            email: "booker@test.local",
            passwordHash: "x",
          },
        }),
        db.user.create({
          data: { name: "Other", email: "other@test.local", passwordHash: "x" },
        }),
      ]);
      userId = user.id;
      otherUserId = other.id;
    });

    after(async () => {
      await db?.$disconnect();
    });

    beforeEach(async () => {
      await db.booking.deleteMany();
    });

    it("books tickets, priced on the server, and reduces availability", async () => {
      const event = await makeEvent({ capacity: 5, priceCents: 2500 });

      const result = await createBooking(db, {
        userId,
        eventId: event.id,
        quantity: 3,
      });

      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.match(result.booking.reference, BOOKING_REFERENCE_PATTERN);
      assert.equal(result.booking.quantity, 3);
      assert.equal(result.booking.unitPriceCents, 2500);
      assert.equal(result.booking.totalPriceCents, 7500);
      assert.equal(await ticketsSold(event.id), 3);

      const stored = await db.booking.findUniqueOrThrow({
        where: { id: result.booking.id },
      });
      assert.equal(stored.status, "CONFIRMED");
      assert.equal(stored.userId, userId);
      assert.equal(stored.unitPriceCents, 2500);
      assert.equal(stored.totalPriceCents, 7500);
    });

    it("books free events with a zero total", async () => {
      const event = await makeEvent({ priceCents: 0 });
      const result = await createBooking(db, {
        userId,
        eventId: event.id,
        quantity: 2,
      });
      assert.equal(result.ok && result.booking.totalPriceCents, 0);
    });

    it("rejects invalid quantities without touching the event", async () => {
      const event = await makeEvent({ capacity: 50 });
      for (const quantity of [0, -1, 11, 1.5, Number.NaN]) {
        const result = await createBooking(db, {
          userId,
          eventId: event.id,
          quantity,
        });
        assert.deepEqual(result, { ok: false, error: "INVALID_QUANTITY" });
      }
      assert.equal(await ticketsSold(event.id), 0);
    });

    it("rejects unknown, unpublished, cancelled and past events", async () => {
      const draft = await makeEvent({ status: "DRAFT" });
      const cancelled = await makeEvent({ status: "CANCELLED" });
      const past = await makeEvent({ startsAt: new Date(Date.now() - HOUR) });

      const book = (eventId: string) =>
        createBooking(db, { userId, eventId, quantity: 1 });

      assert.deepEqual(await book("doesnotexist"), {
        ok: false,
        error: "EVENT_NOT_FOUND",
      });
      assert.deepEqual(await book(draft.id), {
        ok: false,
        error: "EVENT_NOT_PUBLISHED",
      });
      assert.deepEqual(await book(cancelled.id), {
        ok: false,
        error: "EVENT_NOT_PUBLISHED",
      });
      assert.deepEqual(await book(past.id), {
        ok: false,
        error: "EVENT_STARTED",
      });

      for (const event of [draft, cancelled, past]) {
        assert.equal(await ticketsSold(event.id), 0);
      }
      assert.equal(await db.booking.count(), 0);
    });

    it("refuses more tickets than are available, and sold-out events", async () => {
      const event = await makeEvent({ capacity: 5, ticketsSold: 3 });

      assert.deepEqual(
        await createBooking(db, { userId, eventId: event.id, quantity: 3 }),
        { ok: false, error: "INSUFFICIENT_TICKETS", ticketsLeft: 2 },
      );
      assert.equal(await ticketsSold(event.id), 3);

      const ok = await createBooking(db, {
        userId,
        eventId: event.id,
        quantity: 2,
      });
      assert.equal(ok.ok, true);
      assert.equal(await ticketsSold(event.id), 5);

      assert.deepEqual(
        await createBooking(db, { userId, eventId: event.id, quantity: 1 }),
        { ok: false, error: "SOLD_OUT" },
      );
      assert.equal(await ticketsSold(event.id), 5);
    });

    it("gives every booking a unique reference", async () => {
      const event = await makeEvent({ capacity: 500 });
      const references = new Set<string>();
      for (let i = 0; i < 40; i++) {
        const result = await createBooking(db, {
          userId,
          eventId: event.id,
          quantity: 1,
        });
        assert.equal(result.ok, true);
        if (result.ok) references.add(result.booking.reference);
      }
      assert.equal(references.size, 40);
    });

    it("retries with a new reference when one is already taken", async () => {
      const event = await makeEvent({ capacity: 10 });
      const first = await createBooking(
        db,
        { userId, eventId: event.id, quantity: 1 },
        { generateReference: () => "EVC-AAAAAA" },
      );
      assert.equal(first.ok, true);

      const candidates = ["EVC-AAAAAA", "EVC-BBBBBB"];
      const second = await createBooking(
        db,
        { userId: otherUserId, eventId: event.id, quantity: 2 },
        { generateReference: () => candidates.shift()! },
      );
      assert.equal(second.ok && second.booking.reference, "EVC-BBBBBB");
      // The failed attempt's reservation was rolled back: 1 + 2, not 1 + 2 + 2.
      assert.equal(await ticketsSold(event.id), 3);
      assert.equal(await bookedQuantity(event.id), 3);
    });

    it("rolls back the ticket count when the booking cannot be saved", async () => {
      const event = await makeEvent({ capacity: 10 });
      await createBooking(
        db,
        { userId, eventId: event.id, quantity: 1 },
        { generateReference: () => "EVC-CCCCCC" },
      );

      // Every reference clashes: the UPDATE succeeds, the INSERT fails.
      const clash = await createBooking(
        db,
        { userId, eventId: event.id, quantity: 4 },
        { generateReference: () => "EVC-CCCCCC" },
      );
      assert.deepEqual(clash, { ok: false, error: "REFERENCE_CONFLICT" });

      // A failure of another kind (the user no longer exists).
      const reported: unknown[] = [];
      const failed = await createBooking(
        db,
        { userId: "missinguser", eventId: event.id, quantity: 4 },
        { reportError: (error) => reported.push(error) },
      );
      assert.equal(reported.length, 1, "the real error is logged, not shown");
      assert.deepEqual(failed, { ok: false, error: "TRANSACTION_FAILED" });

      assert.equal(await ticketsSold(event.id), 1);
      assert.equal(await bookedQuantity(event.id), 1);
      assert.equal(await db.booking.count({ where: { eventId: event.id } }), 1);
    });

    it("never oversells under concurrent bookings", async () => {
      for (let round = 0; round < 5; round++) {
        const capacity = 25;
        const event = await makeEvent({ capacity });
        // 60 simultaneous requests for 1-4 tickets each: far more than capacity.
        const quantities = Array.from({ length: 60 }, (_, i) => (i % 4) + 1);

        const results = await Promise.all(
          quantities.map((quantity, i) =>
            createBooking(db, {
              userId: i % 2 ? userId : otherUserId,
              eventId: event.id,
              quantity,
            }),
          ),
        );

        const succeeded = results.filter((r) => r.ok);
        const soldInBookings = succeeded.reduce(
          (sum, r) => sum + (r.ok ? r.booking.quantity : 0),
          0,
        );
        const sold = await ticketsSold(event.id);

        assert.ok(
          sold <= capacity,
          `round ${round}: sold ${sold} > ${capacity}`,
        );
        assert.equal(sold, soldInBookings, "ticketsSold matches the bookings");
        assert.equal(await bookedQuantity(event.id), sold);
        // Every failure is a capacity failure, not a crash.
        for (const r of results) {
          if (!r.ok) {
            assert.ok(
              r.error === "SOLD_OUT" || r.error === "INSUFFICIENT_TICKETS",
              `unexpected ${r.error}`,
            );
          }
        }
        // With this much demand, the event should end up (almost) full: any
        // gap must be smaller than the smallest rejected request.
        const smallestRejected = Math.min(
          ...results.flatMap((r, i) => (r.ok ? [] : [quantities[i]])),
        );
        assert.ok(capacity - sold < smallestRejected);
      }
    });

    it("sells exactly the capacity when everyone wants one ticket", async () => {
      const event = await makeEvent({ capacity: 30 });
      const results = await Promise.all(
        Array.from({ length: 80 }, () =>
          createBooking(db, { userId, eventId: event.id, quantity: 1 }),
        ),
      );
      assert.equal(results.filter((r) => r.ok).length, 30);
      assert.equal(await ticketsSold(event.id), 30);
      assert.equal(await bookedQuantity(event.id), 30);
    });

    it("is backed by a database constraint against overselling", async () => {
      const event = await makeEvent({ capacity: 5 });
      await assert.rejects(
        db.event.update({
          where: { id: event.id },
          data: { ticketsSold: 6 },
        }),
      );
      assert.equal(await ticketsSold(event.id), 0);
    });
  },
);
