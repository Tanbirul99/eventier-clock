import { expect, test } from "@playwright/test";

import { logOut, uniqueSuffix } from "./helpers";

test("a visitor registers, books tickets and finds them in the dashboard", async ({
  page,
}) => {
  const suffix = uniqueSuffix();
  const email = `e2e-${suffix}@example.com`;

  // 1. Register a new account.
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Playwright Visitor");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(`Secret-${suffix}-1`);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");
  await expect(
    page.getByRole("heading", { name: "Hi, Playwright" }),
  ).toBeVisible();

  // 2. Browse to an event.
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Events" })
    .click();
  await page.getByRole("searchbox").fill("Midnight Jazz");
  await page.getByRole("searchbox").press("Enter");
  await page
    .getByRole("link", { name: /Midnight Jazz Sessions/ })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Midnight Jazz Sessions" }),
  ).toBeVisible();

  // 3. Book two tickets ($35.00 each).
  await page.getByRole("button", { name: "Add one ticket" }).click();
  await expect(page.getByText("2 × $35.00")).toBeVisible();
  await page.getByRole("button", { name: "Book now" }).click();

  // 4. The confirmation page shows the booking.
  await page.waitForURL(/\/bookings\/[a-z0-9]+\?new=1$/);
  await expect(
    page.getByText("Booking confirmed", { exact: true }),
  ).toBeVisible();
  const reference = (
    await page.getByRole("heading", { level: 1 }).textContent()
  )?.trim();
  expect(reference).toMatch(/^EVC-[A-Z2-9]{6}$/);
  await expect(page.getByText("$70.00").first()).toBeVisible();

  // 5. The booking appears in the dashboard.
  await page.goto("/dashboard");
  const card = page.getByRole("article").filter({ hasText: reference! });
  await expect(card).toContainText("Midnight Jazz Sessions");
  await expect(card).toContainText("Confirmed");

  // Cancelling returns the booking to history as cancelled.
  await card.getByRole("button", { name: "Cancel booking" }).click();
  await card.getByRole("button", { name: "Yes, cancel booking" }).click();
  await expect(
    page.getByText(
      `Booking ${reference} for Midnight Jazz Sessions was cancelled`,
    ),
  ).toBeVisible();
  await page.goto("/dashboard?tab=history");
  await expect(
    page.getByRole("article").filter({ hasText: reference! }),
  ).toContainText("Cancelled");

  await logOut(page);
});

test("the one-click demo user sees sample bookings", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue as demo user" }).click();
  await page.waitForURL("**/dashboard");
  await expect(page.getByRole("heading", { name: "Hi, Demo" })).toBeVisible();
  await expect(page.getByText("EVC-DEMA23")).toBeVisible();
  await logOut(page);
});

test("regular users can't open admin pages", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Continue as demo user" }).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/admin/events");
  await page.waitForURL("**/dashboard");
  await expect(
    page.getByRole("heading", { name: "Events", level: 1 }),
  ).toHaveCount(0);
  await logOut(page);
});
