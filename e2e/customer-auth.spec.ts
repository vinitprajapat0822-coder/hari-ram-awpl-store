import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("customer login page presents the animated Liquid Glass experience", async ({ page }) => {
  await page.goto("login/");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Remember me" })).toBeChecked();
  await expect(page.getByRole("link", { name: "Continue browsing the catalogue" })).toHaveAttribute("href", "/hari-ram-awpl-store/");
});

test("registration validates matching passwords before authentication", async ({ page }) => {
  await page.goto("login/");
  await page.getByRole("button", { name: "Register now" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await page.getByLabel("Full name").fill("Test Customer");
  await page.getByLabel("Email address").fill("customer@example.com");
  await page.getByLabel("Password", { exact: true }).fill("secure-pass-123");
  await page.getByLabel("Confirm password").fill("different-pass-456");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.locator(".auth-error")).toHaveText("Your passwords do not match.");
});

test("forgot password offers an email reset flow", async ({ page }) => {
  await page.goto("login/");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Back to sign in/ })).toBeVisible();
});

test("login page has no detectable serious accessibility violations", async ({ page }) => {
  await page.goto("login/");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter(item => ["critical", "serious"].includes(item.impact ?? ""))).toEqual([]);
});

test("catalogue remains accessible without signing in", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1, name: "Everyday essentials, one clear catalogue." })).toBeVisible();
  await expect(page.getByTestId("product-grid")).toBeVisible();
});

const resetRateLimitCors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "apikey,authorization,content-type,x-client-info",
  "content-type": "application/json",
};

test("password reset rate limits show English cooldown guidance and prevent duplicate email requests", async ({ page }) => {
  let resetRequests = 0;
  await page.route("**/auth/v1/recover**", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: resetRateLimitCors, body: "" });
      return;
    }
    resetRequests += 1;
    await route.fulfill({
      status: 429,
      headers: resetRateLimitCors,
      body: JSON.stringify({ message: "Rate limit exceeded" }),
    });
  });

  await page.goto("login/");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email address").fill("rate-limit@example.test");
  const form = page.locator("form");
  const submit = form.locator('button[type="submit"]');
  await submit.click();

  await expect(page.getByRole("alert")).toContainText("Wait at least 60 seconds");
  await expect(submit).toBeDisabled();
  await form.evaluate((element) => element.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(resetRequests).toBe(1);
});

test("password reset rate limits display their retry guidance in Hindi", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("lang", "hi");
  });
  let resetRequests = 0;
  await page.route("**/auth/v1/recover**", async (route) => {
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: resetRateLimitCors, body: "" });
      return;
    }
    resetRequests += 1;
    await route.fulfill({
      status: 429,
      headers: resetRateLimitCors,
      body: JSON.stringify({ code: "over_email_send_rate_limit", message: "Email rate limit exceeded" }),
    });
  });

  await page.goto("login/");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page.getByRole("button", { name: "पासवर्ड भूल गए?" }).click();
  await page.getByLabel("ईमेल पता").fill("rate-limit@example.test");
  const form = page.locator("form");
  const submit = form.locator('button[type="submit"]');
  await submit.click();

  await expect(page.getByRole("alert")).toContainText("कम से कम 60 सेकंड");
  await expect(submit).toBeDisabled();
  await form.evaluate((element) => element.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  expect(resetRequests).toBe(1);
});
