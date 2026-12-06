/**
 * Server-side authorization helpers. The session (Auth.js) and the database
 * are replaced with stubs so each decision can be checked on its own: the
 * role always comes from the database, never from the session cookie.
 */
import assert from "node:assert/strict";

import { beforeEach, describe, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findUnique: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({ db: { user: { findUnique: mocks.findUnique } } }));
vi.mock("next/cache", () => ({ io: async () => {} }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

const { AuthorizationError, assertAdmin, requireAdmin, requireUser } =
  await import("@/lib/auth/session");

function signedInAs(role: "USER" | "ADMIN", sessionRole = role) {
  mocks.auth.mockResolvedValue({ user: { id: "u1", role: sessionRole } });
  mocks.findUnique.mockResolvedValue({
    id: "u1",
    name: "Ada",
    email: "ada@test.local",
    role,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("assertAdmin (server actions)", () => {
  it("allows an admin", async () => {
    signedInAs("ADMIN");
    const user = await assertAdmin();
    assert.equal(user.role, "ADMIN");
    assert.deepEqual(mocks.findUnique.mock.calls[0][0].where, { id: "u1" });
  });

  it("rejects logged-out visitors and regular users", async () => {
    mocks.auth.mockResolvedValue(null);
    await assert.rejects(assertAdmin(), AuthorizationError);

    signedInAs("USER");
    await assert.rejects(assertAdmin(), AuthorizationError);
  });

  it("uses the database role, not the role in the session cookie", async () => {
    // Demoted since logging in: the cookie still says ADMIN.
    signedInAs("USER", "ADMIN");
    await assert.rejects(assertAdmin(), AuthorizationError);
  });

  it("rejects a session whose account was deleted", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "gone", role: "ADMIN" } });
    mocks.findUnique.mockResolvedValue(null);
    await assert.rejects(assertAdmin(), AuthorizationError);
  });
});

describe("requireUser and requireAdmin (pages)", () => {
  it("send logged-out visitors to login and back", async () => {
    mocks.auth.mockResolvedValue(null);
    await assert.rejects(
      requireUser("/dashboard?tab=past"),
      /REDIRECT:\/login\?callbackUrl=%2Fdashboard%3Ftab%3Dpast/,
    );
  });

  it("clear a session whose account no longer exists instead of looping", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "gone", role: "USER" } });
    mocks.findUnique.mockResolvedValue(null);
    await assert.rejects(
      requireUser("/dashboard"),
      /REDIRECT:\/auth\/session-expired\?callbackUrl=%2Fdashboard/,
    );
  });

  it("send regular users away from admin pages", async () => {
    signedInAs("USER");
    await assert.rejects(requireAdmin("/admin"), /REDIRECT:\/dashboard/);
  });

  it("let admins in", async () => {
    signedInAs("ADMIN");
    assert.equal((await requireAdmin("/admin")).role, "ADMIN");
  });
});
