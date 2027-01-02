import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { getGoogleOAuthRedirectUrl, NATIVE_AUTH_CALLBACK_URL, parseNativeOAuthCallback } from "../src/lib/auth-redirect";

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
  await expect(page.getByRole("region", { name: "Featured products" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("product-grid")).toBeVisible();
});


test("Google OAuth redirects use the Pages base path and dedicated Android callback", async () => {
  expect(getGoogleOAuthRedirectUrl("https://vinitprajapat0822-coder.github.io", false)).toBe(
    "https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/login/",
  );
  expect(getGoogleOAuthRedirectUrl("https://vinitprajapat0822-coder.github.io", true)).toBe(
    NATIVE_AUTH_CALLBACK_URL,
  );
  expect(parseNativeOAuthCallback("com.hariram.awplstore://auth/callback?code=test-code")).toEqual({
    code: "test-code",
    accessToken: null,
    refreshToken: null,
    error: null,
  });
  expect(parseNativeOAuthCallback("com.hariram.awplstore://other/callback?code=test-code")).toBeNull();

  expect(parseNativeOAuthCallback(
    "com.hariram.awplstore://auth/callback#access_token=test-access&refresh_token=test-refresh&token_type=bearer",
  )).toEqual({
    code: null,
    accessToken: "test-access",
    refreshToken: "test-refresh",
    error: null,
  });
});

test("Google OAuth requests the account picker and the exact GitHub Pages login redirect", async ({ page }) => {
  let authorizationUrl = "";
  await page.route("**/auth/v1/authorize**", async (route) => {
    authorizationUrl = route.request().url();
    await route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<!doctype html><title>OAuth request intercepted by Playwright</title>",
    });
  });

  await page.goto("login/");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect.poll(() => authorizationUrl).not.toBe("");
  const authorization = new URL(authorizationUrl);
  expect(authorization.searchParams.get("provider")).toBe("google");
  expect(authorization.searchParams.get("prompt")).toBe("select_account");
  expect(authorization.searchParams.get("redirect_to")).toBe(
    "http://127.0.0.1:3000/hari-ram-awpl-store/login/",
  );
});

test("Account Sidebar sign-in modal includes Google OAuth without requiring a password", async ({ page }) => {
  await page.goto("./");
  await page.getByTestId("open-account-sidebar").click();
  await page.getByTestId("account-sidebar-drawer").getByRole("button", { name: "Sign in / Sign up" }).click();
  const modal = page.getByTestId("auth-gate-modal");
  await expect(modal).toBeVisible();
  await expect(modal.getByTestId("auth-gate-google")).toBeVisible();
  await expect(modal.getByTestId("auth-gate-google")).toContainText("Continue with Google");
});


test("Google OAuth errors map to actionable network, cancellation, configuration and redirect states", async () => {
  const { getGoogleOAuthErrorKind, getGoogleOAuthErrorTranslationKey } = await import("../src/lib/google-oauth-errors");
  expect(getGoogleOAuthErrorKind(new TypeError("Failed to fetch"))).toBe("network");
  expect(getGoogleOAuthErrorKind("access_denied: user cancelled")).toBe("cancelled");
  expect(getGoogleOAuthErrorKind("Unsupported provider: google")).toBe("configuration");
  expect(getGoogleOAuthErrorKind("redirect_to URL is not allowed")).toBe("redirect");
  expect(getGoogleOAuthErrorTranslationKey("network")).toBe("googleNetworkError");
  expect(getGoogleOAuthErrorTranslationKey("cancelled")).toBe("googleCancelled");
  expect(getGoogleOAuthErrorTranslationKey("configuration")).toBe("googleConfigurationError");
  expect(getGoogleOAuthErrorTranslationKey("redirect")).toBe("googleRedirectError");
});
