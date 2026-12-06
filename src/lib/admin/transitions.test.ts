import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  availableActions,
  checkTransition,
  isEditable,
} from "@/lib/admin/transitions";

const now = new Date("2026-12-10T12:00:00Z");
const future = new Date("2026-12-20T19:00:00Z");
const past = new Date("2026-12-01T19:00:00Z");

describe("checkTransition", () => {
  it("allows the defined transitions", () => {
    assert.deepEqual(checkTransition("publish", "DRAFT", future, now), {
      ok: true,
      to: "PUBLISHED",
    });
    assert.deepEqual(checkTransition("unpublish", "PUBLISHED", future, now), {
      ok: true,
      to: "DRAFT",
    });
    assert.deepEqual(checkTransition("cancel", "DRAFT", future, now), {
      ok: true,
      to: "CANCELLED",
    });
    assert.deepEqual(checkTransition("cancel", "PUBLISHED", future, now), {
      ok: true,
      to: "CANCELLED",
    });
  });

  it("refuses invalid transitions", () => {
    const invalid = { ok: false, reason: "INVALID_TRANSITION" };
    assert.deepEqual(
      checkTransition("publish", "PUBLISHED", future, now),
      invalid,
    );
    assert.deepEqual(
      checkTransition("unpublish", "DRAFT", future, now),
      invalid,
    );
    // Cancelled is final.
    assert.deepEqual(
      checkTransition("publish", "CANCELLED", future, now),
      invalid,
    );
    assert.deepEqual(
      checkTransition("unpublish", "CANCELLED", future, now),
      invalid,
    );
    assert.deepEqual(
      checkTransition("cancel", "CANCELLED", future, now),
      invalid,
    );
  });

  it("refuses publishing or cancelling an event that has started", () => {
    const started = { ok: false, reason: "EVENT_STARTED" };
    assert.deepEqual(checkTransition("publish", "DRAFT", past, now), started);
    assert.deepEqual(
      checkTransition("cancel", "PUBLISHED", past, now),
      started,
    );
    assert.deepEqual(checkTransition("publish", "DRAFT", now, now), started);
    // Hiding a past event is still allowed.
    assert.equal(checkTransition("unpublish", "PUBLISHED", past, now).ok, true);
  });
});

describe("availableActions", () => {
  it("lists only allowed actions", () => {
    assert.deepEqual(availableActions("DRAFT", future, now), [
      "publish",
      "cancel",
    ]);
    assert.deepEqual(availableActions("PUBLISHED", future, now), [
      "unpublish",
      "cancel",
    ]);
    assert.deepEqual(availableActions("CANCELLED", future, now), []);
    assert.deepEqual(availableActions("PUBLISHED", past, now), ["unpublish"]);
    assert.deepEqual(availableActions("DRAFT", past, now), []);
  });
});

describe("isEditable", () => {
  it("locks cancelled events", () => {
    assert.equal(isEditable("DRAFT"), true);
    assert.equal(isEditable("PUBLISHED"), true);
    assert.equal(isEditable("CANCELLED"), false);
  });
});
