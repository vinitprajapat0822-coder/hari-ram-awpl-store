import { expect, test } from "@playwright/test";

test("branded offline fallback provides retry and bundled read-only catalogue", async ({ page, context }) => {
  await page.goto("offline.html");

  await expect(page.getByRole("heading", { name: "The live store could not be reached." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry live store" })).toBeVisible();

  const browse = page.getByRole("link", { name: "Browse bundled offline catalogue" });
  await expect(browse).toHaveAttribute("href", "https://localhost/hari-ram-awpl-store/android-offline/offline.html");

  await context.setOffline(true);
  await expect(page.locator("#connection-status")).toContainText("No internet connection detected");

  await context.setOffline(false);
  await expect(page.locator("#connection-status")).toContainText("Internet access is detected");
});

