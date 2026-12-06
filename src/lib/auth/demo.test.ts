import assert from "node:assert/strict";

import { describe, it } from "vitest";

import {
  DEMO_ACCOUNTS,
  isDemoEmail,
  isDemoLoginEnabled,
  parseDemoRole,
} from "@/lib/auth/demo";

describe("demo accounts", () => {
  it("use reserved .example addresses and fixed roles", () => {
    assert.match(DEMO_ACCOUNTS.user.email, /@[a-z-]+\.example$/);
    assert.match(DEMO_ACCOUNTS.admin.email, /@[a-z-]+\.example$/);
    assert.equal(DEMO_ACCOUNTS.user.role, "USER");
    assert.equal(DEMO_ACCOUNTS.admin.role, "ADMIN");
    assert.equal(isDemoEmail(DEMO_ACCOUNTS.user.email), true);
    assert.equal(isDemoEmail("someone@example.com"), false);
  });

  it("accepts only the two demo role names", () => {
    assert.equal(parseDemoRole("user"), "user");
    assert.equal(parseDemoRole("admin"), "admin");
    for (const bad of ["ADMIN", "root", "", null, undefined, 1, ["admin"]]) {
      assert.equal(parseDemoRole(bad), null);
    }
  });

  it("enables the demo user by default and the demo admin only on request", () => {
    assert.equal(isDemoLoginEnabled("user", {}), true);
    assert.equal(
      isDemoLoginEnabled("user", { DEMO_USER_LOGIN: "false" }),
      false,
    );
    assert.equal(isDemoLoginEnabled("admin", {}), false);
    assert.equal(isDemoLoginEnabled("admin", { DEMO_ADMIN_LOGIN: "1" }), false);
    assert.equal(
      isDemoLoginEnabled("admin", { DEMO_ADMIN_LOGIN: "true" }),
      true,
    );
  });
});
