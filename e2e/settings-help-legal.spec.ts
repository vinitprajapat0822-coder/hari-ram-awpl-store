import { expect, test } from "@playwright/test";

test.describe("Settings, Help and Legal Hub", () => {
  test("settings is public and exposes searchable settings groups", async ({ page }) => {
    await page.goto("settings/");
    await expect(page.getByRole("heading", { name: /Settings & App Info|सेटिंग्स और ऐप जानकारी/i })).toBeVisible();
    await expect(page.getByTestId("settings-account")).toBeVisible();
    await expect(page.getByTestId("settings-language")).toBeVisible();
    await expect(page.getByTestId("settings-appearance")).toBeVisible();
    await expect(page.getByTestId("settings-storage")).toBeVisible();
    await expect(page.getByTestId("settings-app-info")).toBeVisible();
    await page.getByTestId("settings-search").fill("reduced motion");
    await expect(page.getByTestId("settings-appearance")).toBeVisible();
    await expect(page.getByTestId("settings-account")).toHaveCount(0);
    await page.getByTestId("settings-search").fill("cache");
    await expect(page.getByTestId("settings-storage")).toBeVisible();
  });

  test("language and reduced-motion preferences persist locally", async ({ page }) => {
    await page.goto("settings/");
    await page.getByTestId("settings-language-select").selectOption("hi");
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.locator("html")).toHaveAttribute("data-lang", "hi");
    const toggle = page.getByTestId("reduced-motion-switch");
    const previous = await toggle.getAttribute("aria-checked");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", previous === "true" ? "false" : "true");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("hr-reduced-motion"))).toBe(previous === "true" ? "false" : "true");
  });

  test("issue report includes build metadata and excludes query, fragment and credentials", async ({ page }) => {
    await page.goto("help/");
    await page.evaluate(() => history.replaceState(null, "", location.pathname + "?session=private-test#private-fragment"));
    await page.getByTestId("open-issue-report").click();
    await page.getByLabel(/Short summary|संक्षिप्त सार/i).fill("Help search does not open");
    await page.getByLabel(/Details/).fill("The issue started after changing the filter. password=not-a-real-secret ghp_abcdefghijklmnopqrstuvwxyz1234567890");
    await page.getByRole("button", { name: /Prepare sanitized report|साफ़ रिपोर्ट तैयार करें/i }).click();
    const report = page.getByTestId("issue-report-preview");
    await expect(report).toContainText("Build:");
    await expect(report).toContainText("Commit:");
    await expect(report).toContainText("Route: /hari-ram-awpl-store/help/");
    await expect(report).toContainText("Offline:");
    await expect(report).not.toContainText("session=private-test");
    await expect(report).not.toContainText("#private-fragment");
    await expect(report).not.toContainText("not-a-real-secret");
    await expect(report).not.toContainText("ghp_");
  });

  test("terms, privacy and third-party licenses are reachable", async ({ page }) => {
    await page.goto("settings/");
    await page.getByRole("link", { name: /Terms of Use|उपयोग की शर्तें/i }).click();
    await expect(page.getByRole("heading", { name: /Terms of Use|उपयोग की शर्तें/i })).toBeVisible();
    await page.goto("privacy/");
    await expect(page.getByRole("heading", { name: /Privacy Policy|गोपनीयता नीति/i })).toBeVisible();
    await page.goto("licenses/");
    await expect(page.getByRole("heading", { name: /Third-Party Licenses|तृतीय-पक्ष लाइसेंस/i })).toBeVisible();
    await expect(page.getByText("Supabase JavaScript")).toBeVisible();
  });
});
