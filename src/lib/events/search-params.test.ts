import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildEventsHref,
  MAX_QUERY_LENGTH,
  parseEventFilters,
} from "@/lib/events/search-params";

describe("parseEventFilters", () => {
  it("returns defaults for empty params", () => {
    assert.deepEqual(parseEventFilters({}), {
      q: "",
      category: undefined,
      page: 1,
    });
  });

  it("trims and collapses whitespace in the search query", () => {
    assert.equal(parseEventFilters({ q: "  jazz   night " }).q, "jazz night");
  });

  it("limits the search query length", () => {
    const q = parseEventFilters({ q: "a".repeat(500) }).q;
    assert.equal(q.length, MAX_QUERY_LENGTH);
  });

  it("uses the first value when a param is repeated", () => {
    const filters = parseEventFilters({
      q: ["first", "second"],
      page: ["2", "3"],
    });
    assert.equal(filters.q, "first");
    assert.equal(filters.page, 2);
  });

  it("accepts known categories case-insensitively", () => {
    assert.equal(parseEventFilters({ category: "music" }).category, "MUSIC");
    assert.equal(parseEventFilters({ category: "Tech" }).category, "TECH");
  });

  it("ignores unknown categories", () => {
    assert.equal(
      parseEventFilters({ category: "politics" }).category,
      undefined,
    );
    assert.equal(
      parseEventFilters({ category: "'; DROP TABLE events;--" }).category,
      undefined,
    );
  });

  it("falls back to page 1 for invalid page numbers", () => {
    for (const page of ["0", "-3", "abc", "1.5", "1e3", "", "99999"]) {
      assert.equal(parseEventFilters({ page }).page, 1, `page=${page}`);
    }
  });

  it("accepts valid page numbers", () => {
    assert.equal(parseEventFilters({ page: "4" }).page, 4);
  });
});

describe("buildEventsHref", () => {
  it("returns the bare path when there are no filters", () => {
    assert.equal(buildEventsHref({}), "/events");
    assert.equal(buildEventsHref({ q: "", page: 1 }), "/events");
  });

  it("encodes the query, lowercases the category and keeps page > 1", () => {
    assert.equal(
      buildEventsHref({ q: "rock & roll", category: "MUSIC", page: 2 }),
      "/events?q=rock+%26+roll&category=music&page=2",
    );
  });

  it("round-trips through parseEventFilters", () => {
    const filters = { q: "san francisco", category: "TECH" as const, page: 3 };
    const href = buildEventsHref(filters);
    const params = Object.fromEntries(new URL(href, "http://x").searchParams);
    assert.deepEqual(parseEventFilters(params), filters);
  });
});
