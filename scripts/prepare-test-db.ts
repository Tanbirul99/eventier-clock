/**
 * Applies the Prisma migrations to the integration-test database.
 * Usage: npm run test:db:prepare  (needs TEST_DATABASE_URL)
 *
 * Refuses to run against DATABASE_URL / DIRECT_URL or a database whose name
 * doesn't contain "test", so it can never touch the real database.
 */
import "dotenv/config";

import { spawnSync } from "node:child_process";

const url = process.env.TEST_DATABASE_URL;
if (!url) {
  console.error("TEST_DATABASE_URL is not set.");
  process.exit(1);
}
if (
  url === process.env.DATABASE_URL ||
  url === process.env.DIRECT_URL ||
  !/test/i.test(new URL(url).pathname)
) {
  console.error(
    "TEST_DATABASE_URL must be a separate database whose name contains 'test'.",
  );
  process.exit(1);
}

// prisma.config.ts reads DIRECT_URL first, then DATABASE_URL.
const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, DIRECT_URL: url, DATABASE_URL: url },
});
process.exit(result.status ?? 1);
