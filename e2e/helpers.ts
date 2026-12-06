import { expect, type Page } from "@playwright/test";

/** A short unique suffix so repeated runs don't collide. */
export function uniqueSuffix(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** "YYYY-MM-DDTHH:mm" for a datetime-local input, `days` from now. */
export function futureDateTimeInput(days: number, hour = 19): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, 0, 0, 0);
  return date.toISOString().slice(0, 16);
}

export async function logOut(page: Page) {
  await page.getByRole("button", { name: /Account menu/ }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
}

export async function demoLogin(page: Page, role: "user" | "admin") {
  await page.goto("/login");
  await page
    .getByRole("button", {
      name:
        role === "user" ? "Continue as demo user" : "Continue as demo admin",
    })
    .click();
  await page.waitForURL(role === "user" ? "**/dashboard" : "**/admin");
}
