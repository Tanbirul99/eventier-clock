import assert from "node:assert/strict";
import { describe, it } from "vitest";

import {
  DEFAULT_LOGIN_REDIRECT,
  getSafeRedirect,
  loginUrlFor,
  staleSessionUrlFor,
} from "@/lib/auth/redirect";

describe("getSafeRedirect", () => {
  it("keeps same-site paths with their query and hash", () => {
    assert.equal(getSafeRedirect("/dashboard"), "/dashboard");
    assert.equal(
      getSafeRedirect("/events?q=jazz&page=2#top"),
      "/events?q=jazz&page=2#top",
    );
  });

  it("falls back for missing or non-string values", () => {
    assert.equal(getSafeRedirect(undefined), DEFAULT_LOGIN_REDIRECT);
    assert.equal(getSafeRedirect(null), DEFAULT_LOGIN_REDIRECT);
    assert.equal(getSafeRedirect(""), DEFAULT_LOGIN_REDIRECT);
    assert.equal(getSafeRedirect(["/admin"]), DEFAULT_LOGIN_REDIRECT);
    assert.equal(getSafeRedirect(undefined, "/"), "/");
  });

  it("rejects external and protocol-relative URLs", () => {
    for (const value of [
      "https://evil.example",
      "http://evil.example/dashboard",
      "//evil.example",
      "///evil.example",
      "javascript:alert(1)",
      "dashboard",
    ]) {
      assert.equal(getSafeRedirect(value), DEFAULT_LOGIN_REDIRECT, value);
    }
  });

  it("rejects backslash and control-character tricks", () => {
    for (const value of [
      "/\\evil.example",
      "/\\/evil.example",
      "/\t/evil.example",
      "/\n/evil.example",
      "/dashboard\u0000",
    ]) {
      assert.equal(getSafeRedirect(value), DEFAULT_LOGIN_REDIRECT, value);
    }
  });

  it("never sends people back to the login or register forms", () => {
    assert.equal(getSafeRedirect("/login"), DEFAULT_LOGIN_REDIRECT);
    assert.equal(getSafeRedirect("/register?x=1"), DEFAULT_LOGIN_REDIRECT);
  });

  it("rejects overly long values", () => {
    assert.equal(
      getSafeRedirect(`/${"a".repeat(600)}`),
      DEFAULT_LOGIN_REDIRECT,
    );
  });
});

describe("loginUrlFor", () => {
  it("encodes the page to come back to", () => {
    assert.equal(loginUrlFor("/dashboard"), "/login?callbackUrl=%2Fdashboard");
    assert.equal(
      loginUrlFor("/admin?tab=events"),
      "/login?callbackUrl=%2Fadmin%3Ftab%3Devents",
    );
  });

  it("drops unsafe targets", () => {
    assert.equal(loginUrlFor("//evil.example"), "/login");
  });
});

describe("staleSessionUrlFor", () => {
  it("keeps only safe return paths", () => {
    assert.equal(
      staleSessionUrlFor("/dashboard?tab=past"),
      "/auth/session-expired?callbackUrl=%2Fdashboard%3Ftab%3Dpast",
    );
    assert.equal(
      staleSessionUrlFor("https://evil.example"),
      "/auth/session-expired",
    );
  });
});
