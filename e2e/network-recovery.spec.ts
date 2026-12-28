import { expect, test } from "@playwright/test";

const OFFLINE_CATALOG = "/hari-ram-awpl-store/android-offline/offline.html";

test("same-origin HTTP 5xx renders the offline catalogue recovery banner", async ({ page }) => {
  await page.route("**/recovery-probe", (route) => route.fulfill({
    status: 503,
    contentType: "text/plain",
    body: "temporarily unavailable",
  }));
  await page.goto("/hari-ram-awpl-store/");
  await expect(page.locator("html")).toHaveAttribute("data-network-recovery-ready", "true");
  const response = await page.evaluate(async () => (await fetch("/hari-ram-awpl-store/recovery-probe")).status);
  expect(response).toBe(503);
  const banner = page.getByTestId("offline-catalog-banner");
  await expect(banner).toBeVisible();
  await expect(banner.getByRole("link", { name: "Offline catalogue" })).toHaveAttribute("href", OFFLINE_CATALOG);
  await expect(banner.getByRole("button", { name: "Retry now" })).toBeVisible();
});

test("offline and online browser events activate and clear the recovery banner", async ({ page, context }) => {
  await page.goto("/hari-ram-awpl-store/");
  await context.setOffline(true);
  await expect(page.getByTestId("offline-catalog-banner")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByTestId("offline-catalog-banner")).toHaveCount(0);
});

test("Google OAuth callback failure opens an isolated recovery sheet and restores focus", async ({ page }) => {
  await page.goto("/hari-ram-awpl-store/");
  await expect(page.locator("html")).toHaveAttribute("data-network-recovery-ready", "true");
  const returnFocus = page.getByTestId("header-cart-link");
  await returnFocus.focus();
  await page.evaluate(() => window.dispatchEvent(new Event("hariram-google-oauth-error")));
  const dialog = page.getByRole("dialog", { name: "Google sign-in did not finish" });
  const retry = dialog.getByRole("button", { name: "Try sign-in again" });
  const close = dialog.getByRole("button", { name: "Close" });
  await expect(dialog).toBeVisible();
  await expect(retry).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(retry).toBeFocused();
  await close.click();
  await expect(dialog).toHaveCount(0);
  await expect(returnFocus).toBeFocused();
});

test("aborted same-origin request is intercepted without exposing request details", async ({ page }) => {
  await page.route("**/aborted-probe", (route) => route.abort("connectionaborted"));
  await page.goto("/hari-ram-awpl-store/");
  await expect(page.locator("html")).toHaveAttribute("data-network-recovery-ready", "true");
  await page.evaluate(async () => {
    try { await fetch("/hari-ram-awpl-store/aborted-probe"); } catch { /* Expected transport failure. */ }
  });
  await expect(page.getByTestId("offline-catalog-banner")).toBeVisible();
});
