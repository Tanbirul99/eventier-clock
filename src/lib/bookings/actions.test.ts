/**
 * Booking server actions: who is booking or cancelling always comes from the
 * session, never from the form. The services are stubs here; their database
 * behaviour (including concurrency) is covered by the PostgreSQL integration
 * tests.
 */
import assert from "node:assert/strict";

import { beforeEach, describe, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  createBooking: vi.fn(),
  cancelBooking: vi.fn(),
  updateTag: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("@/lib/auth/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/bookings/service", () => ({
  createBooking: mocks.createBooking,
}));
vi.mock("@/lib/bookings/cancel", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/bookings/cancel")>()),
  cancelBooking: mocks.cancelBooking,
}));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/events/queries", () => ({ EVENTS_CACHE_TAG: "events" }));
vi.mock("next/cache", () => ({ updateTag: mocks.updateTag }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

const { bookTicketsAction, cancelBookingAction } =
  await import("@/lib/bookings/actions");

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const USER = {
  id: "user0001",
  name: "Ada",
  email: "a@test.local",
  role: "USER",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("bookTicketsAction", () => {
  it("asks logged-out visitors to log in", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);
    const result = await bookTicketsAction(
      {},
      form({ eventId: "ev1", quantity: "2" }),
    );
    assert.equal(result.code, "UNAUTHENTICATED");
    assert.equal(mocks.createBooking.mock.calls.length, 0);
  });

  it("books for the session user and ignores prices or user ids in the form", async () => {
    mocks.getCurrentUser.mockResolvedValue(USER);
    mocks.createBooking.mockResolvedValue({ ok: true, booking: { id: "bk1" } });
    await assert.rejects(
      bookTicketsAction(
        {},
        form({
          eventId: "ev1",
          quantity: "2",
          userId: "someone-else",
          unitPriceCents: "1",
          totalPriceCents: "2",
        }),
      ),
      /REDIRECT:\/bookings\/bk1\?new=1/,
    );
    assert.deepEqual(mocks.createBooking.mock.calls[0][1], {
      userId: USER.id,
      eventId: "ev1",
      quantity: 2,
    });
  });

  it("rejects invalid quantities before booking", async () => {
    mocks.getCurrentUser.mockResolvedValue(USER);
    for (const quantity of ["0", "11", "1.5", "abc"]) {
      const result = await bookTicketsAction(
        {},
        form({ eventId: "ev1", quantity }),
      );
      assert.equal(result.code, "INVALID_QUANTITY", quantity);
    }
    assert.equal(mocks.createBooking.mock.calls.length, 0);
  });
});

describe("cancelBookingAction", () => {
  it("cancels as the session user, so only their own bookings can match", async () => {
    mocks.getCurrentUser.mockResolvedValue(USER);
    mocks.cancelBooking.mockResolvedValue({
      ok: true,
      booking: { reference: "EVC-ABC234" },
    });
    await assert.rejects(
      cancelBookingAction(
        {},
        form({ bookingId: "bk1", userId: "someone-else", tab: "past" }),
      ),
      /REDIRECT:\/dashboard\?tab=past&cancelled=EVC-ABC234/,
    );
    assert.deepEqual(mocks.cancelBooking.mock.calls[0][1], {
      userId: USER.id,
      bookingId: "bk1",
    });
  });

  it("refuses logged-out visitors and malformed ids", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);
    const loggedOut = await cancelBookingAction({}, form({ bookingId: "bk1" }));
    assert.match(loggedOut.error ?? "", /log in/);

    mocks.getCurrentUser.mockResolvedValue(USER);
    const bad = await cancelBookingAction({}, form({ bookingId: "x'; DROP" }));
    assert.ok(bad.error);
    assert.equal(mocks.cancelBooking.mock.calls.length, 0);
  });
});
