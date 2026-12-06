import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseAdminEventFilters } from "@/lib/admin/filters";
import { isExternalImage } from "@/lib/images";

describe("parseAdminEventFilters", () => {
  it("reads the search and status", () => {
    assert.deepEqual(
      parseAdminEventFilters({ q: "  jazz ", status: "draft" }),
      {
        q: "jazz",
        status: "DRAFT",
      },
    );
    assert.deepEqual(parseAdminEventFilters({ status: "CANCELLED" }), {
      q: "",
      status: "CANCELLED",
    });
  });

  it("ignores unknown statuses and repeated params", () => {
    assert.deepEqual(parseAdminEventFilters({ status: "deleted" }), {
      q: "",
      status: null,
    });
    assert.deepEqual(
      parseAdminEventFilters({ q: ["a", "b"], status: ["published", "draft"] }),
      {
        q: "a",
        status: "PUBLISHED",
      },
    );
  });

  it("limits the search length", () => {
    assert.equal(parseAdminEventFilters({ q: "x".repeat(500) }).q.length, 100);
  });
});

describe("isExternalImage", () => {
  it("detects remote images", () => {
    assert.equal(isExternalImage("https://img.example.com/a.jpg"), true);
    assert.equal(isExternalImage("/images/events/music.svg"), false);
  });
});
