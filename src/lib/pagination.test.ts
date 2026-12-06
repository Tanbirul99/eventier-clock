import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getPageItems } from "@/lib/pagination";

describe("getPageItems", () => {
  it("returns nothing when there are no pages", () => {
    assert.deepEqual(getPageItems(1, 0), []);
  });

  it("lists every page when there are only a few", () => {
    assert.deepEqual(getPageItems(1, 1), [1]);
    assert.deepEqual(getPageItems(3, 7), [1, 2, 3, 4, 5, 6, 7]);
  });

  it("adds ellipses around the current page for long ranges", () => {
    assert.deepEqual(getPageItems(6, 10), [
      1,
      "ellipsis",
      5,
      6,
      7,
      "ellipsis",
      10,
    ]);
  });

  it("omits the leading ellipsis near the start", () => {
    assert.deepEqual(getPageItems(2, 10), [1, 2, 3, "ellipsis", 10]);
  });

  it("omits the trailing ellipsis near the end", () => {
    assert.deepEqual(getPageItems(10, 10), [1, "ellipsis", 9, 10]);
  });
});
