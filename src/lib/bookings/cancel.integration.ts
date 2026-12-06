/**
 * Integration tests for booking cancellation against a real PostgreSQL
 * database, including concurrent cancellations.
 *
 * Run with: npm run test:integration (see service.integration.ts for setup).
 * It deletes all users, events and bookings in the TEST_DATABASE_URL database.
 */
import "dotenv/config";

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import { cancelBooking } from "@/lib/bookings/cancel";
import { createBooking } from "@/lib/bookings/service";

const url = process.env.TEST_DATABASE_URL;
const unsafe =
  !url ||
  url === process.env.DATABASE_URL ||
  url === process.env.DIRECT_URL ||
  !/test/i.test(new URL(url).pathname);

const HOUR = 60 * 60 * 1000;

describe(
  "booking cancellation (PostgreSQL)",
  {
    skip: unsafe
      ? "Set TEST_DATABASE_URL to a disposable *test* database (not DATABASE_URL)"
      : false,
    // Shares the database with service.integration.ts: run one after the other.
    concurrency: false,
  },
  () => {
    let db: PrismaClient;
    let ownerId: string;
    let strangerId: string;

    async function makeEvent(capacity = 20, startsAt?: Date) {
      const n = Math.random().toString(36).slice(2, 10);
      return db.event.create({
        data: {
          slug: `cancel-test-${n}`,
          title: `Cancel test ${n}`,
          description: "Integration test event",
          category: "ARTS",
          venue: "Test Gallery",
          city: "Testville",
          startsAt: startsAt ?? new Date(Date.now() + 72 * HOUR),
          priceCents: 1500,
          capacity,
          imageUrl: "/images/events/arts.svg",
          status: "PUBLISHED",
        },
      });
    }

    /** A real booking made through the booking service. */
    async function book(eventId: string, quantity: number, userId = ownerId) {
      const result = await createBooking(db, { userId, eventId, quantity });
      assert.equal(result.ok, true, "setup booking failed");
      if (!result.ok) throw new Error("unreachable");
      return result.booking;
    }

    async function state(eventId: string, bookingId: string) {
      const [event, booking] = await Promise.all([
        db.event.findUniqueOrThrow({
          where: { id: eventId },
          select: { ticketsSold: true },
        }),
        db.booking.findUniqueOrThrow({
          where: { id: bookingId },
          select: { status: true },
        }),
      ]);
      return { ticketsSold: event.ticketsSold, status: booking.status };
    }

    before(async () => {
      db = new PrismaClient({
        adapter: new PrismaPg({ connectionString: url, max: 20 }),
      });
      await db.$executeRaw`TRUNCATE "bookings", "events", "users" CASCADE`;
      const [owner, stranger] = await Promise.all([
        db.user.create({
          data: { name: "Owner", email: "owner@test.local", passwordHash: "x" },
        }),
        db.user.create({
          data: {
            name: "Stranger",
            email: "stranger@test.local",
            passwordHash: "x",
          },
        }),
      ]);
      ownerId = owner.id;
      strangerId = stranger.id;
    });

    after(async () => {
      await db?.$disconnect();
    });

    it("cancels a booking and returns its tickets", async () => {
      const event = await makeEvent(20);
      const booking = await book(event.id, 3);
      await book(event.id, 2, strangerId);
      assert.equal((await state(event.id, booking.id)).ticketsSold, 5);

      const result = await cancelBooking(db, {
        userId: ownerId,
        bookingId: booking.id,
      });

      assert.equal(result.ok, true);
      assert.equal(result.ok && result.booking.reference, booking.reference);
      assert.deepEqual(await state(event.id, booking.id), {
        ticketsSold: 2,
        status: "CANCELLED",
      });
    });

    it("refuses to cancel a booking twice", async () => {
      const event = await makeEvent();
      const booking = await book(event.id, 2);
      await cancelBooking(db, { userId: ownerId, bookingId: booking.id });

      const again = await cancelBooking(db, {
        userId: ownerId,
        bookingId: booking.id,
      });
      assert.deepEqual(again, { ok: false, error: "ALREADY_CANCELLED" });
      assert.deepEqual(await state(event.id, booking.id), {
        ticketsSold: 0,
        status: "CANCELLED",
      });
    });

    it("refuses another user's booking as if it didn't exist", async () => {
      const event = await makeEvent();
      const booking = await book(event.id, 2);

      const result = await cancelBooking(db, {
        userId: strangerId,
        bookingId: booking.id,
      });
      assert.deepEqual(result, { ok: false, error: "BOOKING_NOT_FOUND" });
      assert.deepEqual(await state(event.id, booking.id), {
        ticketsSold: 2,
        status: "CONFIRMED",
      });

      assert.deepEqual(
        await cancelBooking(db, {
          userId: ownerId,
          bookingId: "nosuchbooking",
        }),
        { ok: false, error: "BOOKING_NOT_FOUND" },
      );
    });

    it("refuses bookings for events that have started", async () => {
      const event = await makeEvent();
      const booking = await book(event.id, 2);

      // Pretend it's now after the event's start time.
      const later = new Date(event.startsAt.getTime() + HOUR);
      const result = await cancelBooking(
        db,
        { userId: ownerId, bookingId: booking.id },
        { now: () => later },
      );
      assert.deepEqual(result, { ok: false, error: "EVENT_STARTED" });
      assert.deepEqual(await state(event.id, booking.id), {
        ticketsSold: 2,
        status: "CONFIRMED",
      });
    });

    it("makes cancelled tickets bookable again", async () => {
      const event = await makeEvent(4);
      const booking = await book(event.id, 4);
      const full = await createBooking(db, {
        userId: strangerId,
        eventId: event.id,
        quantity: 1,
      });
      assert.deepEqual(full, { ok: false, error: "SOLD_OUT" });

      await cancelBooking(db, { userId: ownerId, bookingId: booking.id });
      const rebook = await createBooking(db, {
        userId: strangerId,
        eventId: event.id,
        quantity: 4,
      });
      assert.equal(rebook.ok, true);
    });

    it("returns tickets only once under concurrent cancellations", async () => {
      for (let round = 0; round < 5; round++) {
        const event = await makeEvent(30);
        const booking = await book(event.id, 4);
        await book(event.id, 3, strangerId);

        const results = await Promise.all(
          Array.from({ length: 15 }, () =>
            cancelBooking(db, { userId: ownerId, bookingId: booking.id }),
          ),
        );

        const succeeded = results.filter((r) => r.ok).length;
        assert.equal(
          succeeded,
          1,
          `round ${round}: ${succeeded} cancellations`,
        );
        for (const r of results) {
          if (!r.ok) assert.equal(r.error, "ALREADY_CANCELLED");
        }
        // 4 + 3 sold, 4 returned exactly once.
        assert.deepEqual(await state(event.id, booking.id), {
          ticketsSold: 3,
          status: "CANCELLED",
        });
      }
    });

    it("stays consistent while bookings and cancellations interleave", async () => {
      const event = await makeEvent(10);
      const initial = await Promise.all([
        book(event.id, 2),
        book(event.id, 2),
        book(event.id, 3),
      ]);

      const work = [
        ...initial.map((b) =>
          cancelBooking(db, { userId: ownerId, bookingId: b.id }),
        ),
        ...Array.from({ length: 20 }, () =>
          createBooking(db, {
            userId: strangerId,
            eventId: event.id,
            quantity: 2,
          }),
        ),
      ];
      await Promise.all(work);

      const [sold, confirmed] = await Promise.all([
        db.event.findUniqueOrThrow({ where: { id: event.id } }),
        db.booking.aggregate({
          where: { eventId: event.id, status: "CONFIRMED" },
          _sum: { quantity: true },
        }),
      ]);
      assert.ok(sold.ticketsSold <= 10);
      assert.equal(sold.ticketsSold, confirmed._sum.quantity ?? 0);
    });

    it("rolls back the status change if the ticket count can't be updated", async () => {
      const event = await makeEvent(10);
      const booking = await book(event.id, 3);
      // Corrupt the count so returning 3 tickets would make it negative.
      await db.event.update({
        where: { id: event.id },
        data: { ticketsSold: 1 },
      });

      const reported: unknown[] = [];
      const result = await cancelBooking(
        db,
        { userId: ownerId, bookingId: booking.id },
        { reportError: (error) => reported.push(error) },
      );

      assert.deepEqual(result, { ok: false, error: "TRANSACTION_FAILED" });
      assert.equal(reported.length, 1);
      // Neither change was applied.
      assert.deepEqual(await state(event.id, booking.id), {
        ticketsSold: 1,
        status: "CONFIRMED",
      });
    });
  },
);
