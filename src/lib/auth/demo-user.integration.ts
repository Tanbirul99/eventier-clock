/**
 * The demo sign-in lookup against a real PostgreSQL database.
 * Run with: npm run test:integration (see bookings/service.integration.ts).
 */
import "dotenv/config";

import assert from "node:assert/strict";

import { PrismaPg } from "@prisma/adapter-pg";
import { afterAll, beforeAll, describe, it } from "vitest";

import { PrismaClient } from "@/generated/prisma/client";
import { DEMO_ACCOUNTS } from "@/lib/auth/demo";
import { findDemoUser } from "@/lib/auth/demo-user";

const url = process.env.TEST_DATABASE_URL;
const unsafe =
  !url ||
  url === process.env.DATABASE_URL ||
  url === process.env.DIRECT_URL ||
  !/test/i.test(new URL(url).pathname);

// Skipped unless TEST_DATABASE_URL points at a disposable *test* database.
describe.skipIf(unsafe)("demo sign-in (PostgreSQL)", () => {
  let db: PrismaClient;

  beforeAll(async () => {
    db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
    await db.$executeRaw`TRUNCATE "bookings", "events", "users" CASCADE`;
    await db.user.createMany({
      data: [
        { ...DEMO_ACCOUNTS.user, passwordHash: "x" },
        { ...DEMO_ACCOUNTS.admin, passwordHash: "x" },
        {
          name: "Owner",
          email: "owner@test.local",
          role: "ADMIN",
          passwordHash: "x",
        },
      ],
    });
  });

  afterAll(async () => {
    if (!db) return;
    await db.$executeRaw`TRUNCATE "bookings", "events", "users" CASCADE`;
    await db.$disconnect();
  });

  it("signs in to the demo user by default", async () => {
    const user = await findDemoUser(db, "user", {});
    assert.equal(user?.email, DEMO_ACCOUNTS.user.email);
    assert.equal(user?.role, "USER");
    assert.equal(user && "passwordHash" in user, false);
  });

  it("keeps the demo admin off unless enabled", async () => {
    assert.equal(await findDemoUser(db, "admin", {}), null);
    const admin = await findDemoUser(db, "admin", { DEMO_ADMIN_LOGIN: "true" });
    assert.equal(admin?.email, DEMO_ACCOUNTS.admin.email);
  });

  it("can't be used to reach any other account", async () => {
    for (const role of ["owner", "ADMIN", "owner@test.local", "", undefined]) {
      assert.equal(
        await findDemoUser(db, role, { DEMO_ADMIN_LOGIN: "true" }),
        null,
      );
    }
  });

  it("refuses a demo account whose stored role doesn't match", async () => {
    await db.user.update({
      where: { email: DEMO_ACCOUNTS.user.email },
      data: { role: "ADMIN" },
    });
    assert.equal(await findDemoUser(db, "user", {}), null);
    await db.user.update({
      where: { email: DEMO_ACCOUNTS.user.email },
      data: { role: "USER" },
    });
  });

  it("can be turned off", async () => {
    assert.equal(
      await findDemoUser(db, "user", { DEMO_USER_LOGIN: "false" }),
      null,
    );
  });
});
