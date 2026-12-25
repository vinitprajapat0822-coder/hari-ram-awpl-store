import { expect, test } from "@playwright/test";

const APP = "/hari-ram-awpl-store/";

test("AppUpdateBanner offers cache-safe web refresh when a newer bundle is published", async ({ page }) => {
  let manifestRequestUrl = "";
  await page.route("**/app-version.json**", async (route) => {
    manifestRequestUrl = route.request().url();
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "cache-control": "no-store" },
      body: JSON.stringify({
        latestWebVersion: "1.11.0",
        minNativeApkVersion: "1.0.0",
        apkDownloadUrl: "https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest/download/hari-ram-awpl-store.apk",
      }),
    });
  });

  await page.goto(APP);
  const banner = page.getByTestId("app-update-banner");
  await expect(banner).toBeVisible();
  await expect(banner).toContainText("New update available");
  await expect.poll(() => manifestRequestUrl).toMatch(/app-version\\.json\\?t=\\d+$/);
  await expect(banner.getByRole("button", { name: "Refresh Now" })).toBeVisible();

  await banner.getByRole("button", { name: "Refresh Now" }).click();
  await expect.poll(() => new URL(page.url()).searchParams.get("_refresh")).toMatch(/^\d+$/);
});

test("AppUpdateBanner can be dismissed without blocking the page", async ({ page }) => {
  let requests = 0;
  await page.route("**/app-version.json**", async (route) => {
    requests += 1;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        latestWebVersion: "1.11.0",
        minNativeApkVersion: "1.0.0",
        apkDownloadUrl: "https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest/download/hari-ram-awpl-store.apk",
      }),
    });
  });

  await page.goto(APP);
  const banner = page.getByTestId("app-update-banner");
  await expect(banner).toBeVisible();
  await expect(banner).not.toContainText("New APK available");
  await banner.getByRole("button", { name: "Dismiss update notice" }).click();
  await expect(banner).toHaveCount(0);
  await expect(page.getByTestId("header-cart-link")).toBeVisible();
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => requests).toBeGreaterThanOrEqual(2);
  await expect(banner).toHaveCount(0);
});
