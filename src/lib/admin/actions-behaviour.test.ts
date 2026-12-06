/**
 * Admin server actions refuse non-admins before touching anything. The admin
 * check and the event service are stubs here, so we can see that a refused
 * call never reaches the service. (The service itself is tested against
 * PostgreSQL in events-service.integration.ts.)
 */
import assert from "node:assert/strict";

import { beforeEach, describe, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  class AuthorizationError extends Error {}
  return {
    AuthorizationError,
    assertAdmin: vi.fn(),
    createEvent: vi.fn(),
    updateEvent: vi.fn(),
    changeEventStatus: vi.fn(),
    setEventFeatured: vi.fn(),
    deleteEvent: vi.fn(),
    updateTag: vi.fn(),
    redirect: vi.fn((url: string) => {
      throw new Error(`REDIRECT:${url}`);
    }),
  };
});

vi.mock("@/lib/auth/session", () => ({
  AuthorizationError: mocks.AuthorizationError,
  assertAdmin: mocks.assertAdmin,
}));
vi.mock("@/lib/admin/events-service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/admin/events-service")>()),
  createEvent: mocks.createEvent,
  updateEvent: mocks.updateEvent,
  changeEventStatus: mocks.changeEventStatus,
  setEventFeatured: mocks.setEventFeatured,
  deleteEvent: mocks.deleteEvent,
}));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/events/queries", () => ({ EVENTS_CACHE_TAG: "events" }));
vi.mock("next/cache", () => ({ updateTag: mocks.updateTag }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

const actions = await import("@/lib/admin/actions");

const EVENT_ID = "cmevent00000000000000001";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const validEvent = {
  title: "Summer Jazz Night",
  description: "An evening of live jazz under the stars.",
  category: "MUSIC",
  venue: "Riverside Hall",
  city: "Lisbon",
  startsAt: "2027-06-01T19:00",
  price: "25",
  capacity: "100",
  imageUrl: "",
};

const calls = [
  () => actions.createEventAction({}, form(validEvent)),
  () =>
    actions.updateEventAction({}, form({ ...validEvent, eventId: EVENT_ID })),
  () =>
    actions.changeEventStatusAction(
      {},
      form({ eventId: EVENT_ID, action: "cancel" }),
    ),
  () =>
    actions.setEventFeaturedAction(
      {},
      form({ eventId: EVENT_ID, featured: "true" }),
    ),
  () => actions.deleteEventAction({}, form({ eventId: EVENT_ID })),
];

const services = [
  mocks.createEvent,
  mocks.updateEvent,
  mocks.changeEventStatus,
  mocks.setEventFeatured,
  mocks.deleteEvent,
];

beforeEach(() => {
  vi.clearAllMocks();
});

describe("admin actions", () => {
  it("refuse callers who are not admins, without calling the service", async () => {
    mocks.assertAdmin.mockRejectedValue(new mocks.AuthorizationError());
    for (const call of calls) {
      const result = await call();
      assert.equal(result.error, "You need to be an administrator to do that.");
    }
    assert.equal(mocks.assertAdmin.mock.calls.length, calls.length);
    for (const service of services) assert.equal(service.mock.calls.length, 0);
    assert.equal(mocks.updateTag.mock.calls.length, 0);
  });

  it("let admins through to the service", async () => {
    mocks.assertAdmin.mockResolvedValue({ id: "a1", role: "ADMIN" });
    mocks.changeEventStatus.mockResolvedValue({
      ok: true,
      value: { status: "CANCELLED", cancelledBookings: 2 },
    });
    const result = await actions.changeEventStatusAction(
      {},
      form({ eventId: EVENT_ID, action: "cancel" }),
    );
    assert.deepEqual(mocks.changeEventStatus.mock.calls[0].slice(1), [
      EVENT_ID,
      "cancel",
    ]);
    assert.match(result.success ?? "", /2 confirmed bookings were cancelled/);
    assert.deepEqual(mocks.updateTag.mock.calls, [["events"]]);
  });

  it("reject unknown status actions and malformed ids", async () => {
    mocks.assertAdmin.mockResolvedValue({ id: "a1", role: "ADMIN" });
    const bad = await actions.changeEventStatusAction(
      {},
      form({ eventId: EVENT_ID, action: "delete" }),
    );
    assert.equal(bad.error, "Unknown status change.");
    const badId = await actions.deleteEventAction(
      {},
      form({ eventId: "../../etc" }),
    );
    assert.equal(badId.error, "This event no longer exists.");
    assert.equal(mocks.changeEventStatus.mock.calls.length, 0);
    assert.equal(mocks.deleteEvent.mock.calls.length, 0);
  });

  it("validate event forms on the server", async () => {
    mocks.assertAdmin.mockResolvedValue({ id: "a1", role: "ADMIN" });
    const result = await actions.createEventAction(
      {},
      form({ ...validEvent, price: "-3", capacity: "0" }),
    );
    assert.ok(result.fieldErrors?.priceCents);
    assert.ok(result.fieldErrors?.capacity);
    assert.equal(mocks.createEvent.mock.calls.length, 0);
  });
});
