import { execSync } from "node:child_process";

/**
 * Prepares the end-to-end database: refuses anything that isn't clearly a
 * disposable test database, then applies migrations and the demo seed.
 */
export default function globalSetup() {
  const url = process.env.E2E_DATABASE_URL;
  if (!url) {
    throw new Error(
      "Set E2E_DATABASE_URL to a disposable PostgreSQL database whose name contains 'test'.",
    );
  }
  const name = new URL(url).pathname;
  if (
    !/test/i.test(name) ||
    url === process.env.DATABASE_URL ||
    url === process.env.DIRECT_URL
  ) {
    throw new Error(
      "E2E_DATABASE_URL must be a separate test database, never DATABASE_URL.",
    );
  }

  const env = {
    ...process.env,
    DATABASE_URL: url,
    DIRECT_URL: url,
    // Only the shared demo accounts; never copy a personal admin account.
    SEED_ADMIN_EMAIL: "",
    SEED_ADMIN_PASSWORD: "",
  };
  execSync("npx prisma migrate deploy", { env, stdio: "inherit" });
  execSync("npx prisma db seed", { env, stdio: "inherit" });
}
