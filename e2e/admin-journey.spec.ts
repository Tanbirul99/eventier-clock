import { expect, test } from "@playwright/test";

import {
  demoLogin,
  futureDateTimeInput,
  logOut,
  uniqueSuffix,
} from "./helpers";

test("an admin creates and publishes an event that then appears publicly", async ({
  page,
}) => {
  const title = `Playwright Showcase ${uniqueSuffix()}`;

  await demoLogin(page, "admin");
  await expect(
    page.getByRole("heading", { name: "Admin dashboard" }),
  ).toBeVisible();

  // Create a draft.
  await page.getByRole("link", { name: "New event" }).first().click();
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page
    .getByLabel("Description")
    .fill("An end-to-end test event created and published by Playwright.");
  await page.getByLabel("Category").selectOption("TECH");
  await page.getByLabel("Venue").fill("Test Hall");
  await page.getByLabel("City", { exact: true }).fill("Testville");
  await page.getByLabel("Date and time").fill(futureDateTimeInput(45));
  await page.getByLabel("Ticket price (USD)").fill("12.50");
  await page.getByLabel("Capacity").fill("40");
  await page.getByRole("button", { name: "Create draft" }).click();

  await page.waitForURL(/\/admin\/events\/[a-z0-9]+\?saved=created$/);
  await expect(
    page.getByRole("heading", { level: 1, name: title }),
  ).toBeVisible();
  await expect(page.getByText("Draft: hidden from the public")).toBeVisible();
  const adminUrl = page.url();

  // Drafts aren't public.
  await page.goto(`/events?q=${encodeURIComponent(title)}`);
  await expect(page.getByRole("link", { name: new RegExp(title) })).toHaveCount(
    0,
  );

  // Publish it.
  await page.goto(adminUrl);
  await page.getByRole("button", { name: "Publish event" }).click();
  await expect(page.getByText("Event published.")).toBeVisible();

  // It now appears on the public site and can be booked.
  await page.goto(`/events?q=${encodeURIComponent(title)}`);
  await page
    .getByRole("link", { name: new RegExp(title) })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: title }),
  ).toBeVisible();
  await expect(page.getByText("$12.50").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Book now" })).toBeVisible();

  // Clean up: cancel the test event (cancelled events are hidden again).
  await page.goto(adminUrl);
  await page.getByRole("button", { name: "Cancel event" }).click();
  await page.getByRole("button", { name: "Yes, cancel event" }).click();
  await expect(
    page.getByText("Cancelled: hidden from the public"),
  ).toBeVisible();

  await logOut(page);
});
