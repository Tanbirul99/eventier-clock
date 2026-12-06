import "dotenv/config";

import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against a real app and a real, disposable PostgreSQL
 * database (E2E_DATABASE_URL). Global setup migrates and seeds it; the app
 * runs on its own port with the database URLs pointed at it.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;
const databaseUrl = process.env.E2E_DATABASE_URL ?? "";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  // The tests share one database and one demo account: keep them in order.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next dev --port ${PORT}`,
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: databaseUrl,
      DIRECT_URL: databaseUrl,
      // The admin journey signs in through the demo admin button.
      DEMO_ADMIN_LOGIN: "true",
      DEMO_USER_LOGIN: "true",
    },
  },
});
