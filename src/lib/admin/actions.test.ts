/**
 * Guard test: server actions are public endpoints, so every exported admin
 * action must check the ADMIN role before doing anything else. This reads
 * the source so a new action can't be added without that check.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const source = readFileSync(new URL("./actions.ts", import.meta.url), "utf8");

describe("admin server actions", () => {
  it("is a server actions module", () => {
    assert.match(source, /^"use server";/);
  });

  it("verifies the admin role through assertAdmin()", () => {
    const helper = /async function verifyAdmin\(\)[^{]*\{([\s\S]*?)\n\}/.exec(
      source,
    );
    assert.ok(helper, "verifyAdmin() not found");
    assert.match(helper[1], /await assertAdmin\(\);/);
    assert.match(helper[1], /instanceof AuthorizationError\) return false;/);
  });

  it("checks the role first in every exported action", () => {
    const exported = [
      ...source.matchAll(/export async function (\w+)\([\s\S]*?\{\n([^\n]*)/g),
    ];
    const names = exported.map((match) => match[1]);
    assert.deepEqual(names.sort(), [
      "changeEventStatusAction",
      "createEventAction",
      "deleteEventAction",
      "setEventFeaturedAction",
      "updateEventAction",
    ]);
    for (const [, name, firstLine] of exported) {
      assert.equal(
        firstLine.trim(),
        "if (!(await verifyAdmin())) return { error: NOT_ALLOWED };",
        `${name} must start with the admin check`,
      );
    }
  });

  it("exports nothing else that could be called", () => {
    const exports = [
      ...source.matchAll(/^export (?!type )(\w+(?: \w+)?)/gm),
    ].map((m) => m[1]);
    assert.ok(
      exports.every((kind) => kind === "async function"),
      exports.join(", "),
    );
  });
});
