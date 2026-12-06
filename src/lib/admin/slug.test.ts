import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  MAX_SLUG_LENGTH,
  SLUG_PATTERN,
  nextAvailableSlug,
  slugify,
} from "@/lib/admin/slug";

describe("slugify", () => {
  it("makes URL-friendly slugs", () => {
    assert.equal(slugify("Summer Jazz Night"), "summer-jazz-night");
    assert.equal(
      slugify("  Café Jazz & Blues: Live!  "),
      "cafe-jazz-and-blues-live",
    );
    assert.equal(slugify("React 19 -- What's New?"), "react-19-what-s-new");
    assert.equal(slugify("Ünïcödé Fëstívàl"), "unicode-festival");
  });

  it("falls back when nothing usable is left", () => {
    assert.equal(slugify("!!!"), "event");
    assert.equal(slugify("音楽祭"), "event");
  });

  it("limits the length without a trailing hyphen", () => {
    const slug = slugify(`${"a".repeat(79)} b`);
    assert.ok(slug.length <= MAX_SLUG_LENGTH);
    assert.match(slug, SLUG_PATTERN);
  });

  it("always matches the public slug pattern", () => {
    for (const title of [
      "A",
      "Hello -- world --",
      "x".repeat(200),
      "Tech: AI/ML 2027",
    ]) {
      assert.match(slugify(title), SLUG_PATTERN, title);
    }
  });
});

describe("nextAvailableSlug", () => {
  it("returns the base when it is free", () => {
    assert.equal(nextAvailableSlug("jazz", []), "jazz");
    assert.equal(nextAvailableSlug("jazz", ["jazz-night"]), "jazz");
  });

  it("adds the first free number", () => {
    assert.equal(nextAvailableSlug("jazz", ["jazz"]), "jazz-2");
    assert.equal(
      nextAvailableSlug("jazz", ["jazz", "jazz-2", "jazz-3"]),
      "jazz-4",
    );
    assert.equal(nextAvailableSlug("jazz", ["jazz", "jazz-3"]), "jazz-2");
  });

  it("keeps numbered slugs within the length limit", () => {
    const base = "a".repeat(MAX_SLUG_LENGTH);
    const next = nextAvailableSlug(base, [base]);
    assert.equal(next.length, MAX_SLUG_LENGTH);
    assert.ok(next.endsWith("-2"));
    assert.match(next, SLUG_PATTERN);
  });
});
