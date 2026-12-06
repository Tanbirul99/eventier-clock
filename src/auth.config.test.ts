import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { NextRequest } from "next/server";

import { authConfig } from "@/auth.config";

type Role = "USER" | "ADMIN";

/** Runs the proxy's `authorized` callback for a URL and an optional user. */
function check(path: string, role?: Role) {
  const request = new NextRequest(new URL(path, "http://localhost:3000"));
  const auth = role
    ? {
        user: { id: "u1", name: "Test", email: "t@example.com", role },
        expires: new Date(Date.now() + 60_000).toISOString(),
      }
    : null;
  return authConfig.callbacks.authorized({ auth, request });
}

function redirectTarget(result: unknown): string | null {
  if (!(result instanceof Response)) return null;
  const location = result.headers.get("location");
  if (!location) return null;
  const url = new URL(location);
  return `${url.pathname}${url.search}`;
}

describe("authorized (proxy checks)", () => {
  it("leaves public pages open", () => {
    assert.equal(check("/"), true);
    assert.equal(check("/events?q=jazz"), true);
    assert.equal(check("/events/some-event", "USER"), true);
  });

  it("sends logged-out visitors to login and remembers the page", () => {
    assert.equal(
      redirectTarget(check("/dashboard")),
      "/login?callbackUrl=%2Fdashboard",
    );
    assert.equal(
      redirectTarget(check("/dashboard/bookings?page=2")),
      "/login?callbackUrl=%2Fdashboard%2Fbookings%3Fpage%3D2",
    );
    assert.equal(
      redirectTarget(check("/admin")),
      "/login?callbackUrl=%2Fadmin",
    );
  });

  it("requires login for booking confirmation pages", () => {
    assert.equal(
      redirectTarget(check("/bookings/abc123?new=1")),
      "/login?callbackUrl=%2Fbookings%2Fabc123%3Fnew%3D1",
    );
    assert.equal(check("/bookings/abc123", "USER"), true);
  });

  it("lets signed-in users into the dashboard", () => {
    assert.equal(check("/dashboard", "USER"), true);
    assert.equal(check("/dashboard", "ADMIN"), true);
  });

  it("keeps regular users out of admin pages", () => {
    assert.equal(redirectTarget(check("/admin", "USER")), "/dashboard");
    assert.equal(redirectTarget(check("/admin/events", "USER")), "/dashboard");
  });

  it("lets admins into admin pages", () => {
    assert.equal(check("/admin", "ADMIN"), true);
    assert.equal(check("/admin/events", "ADMIN"), true);
  });

  it("does not treat look-alike paths as protected", () => {
    assert.equal(check("/administrator"), true);
    assert.equal(check("/dashboards"), true);
  });

  it("shows the auth forms to guests only", () => {
    assert.equal(check("/login"), true);
    assert.equal(check("/register"), true);
    assert.equal(redirectTarget(check("/login", "USER")), "/dashboard");
    assert.equal(
      redirectTarget(check("/login?callbackUrl=%2Fevents", "USER")),
      "/events",
    );
  });

  it("ignores external callback URLs for signed-in users", () => {
    assert.equal(
      redirectTarget(
        check("/login?callbackUrl=https%3A%2F%2Fevil.example", "USER"),
      ),
      "/dashboard",
    );
  });
});
