import { expect, test } from "@playwright/test";

test("HariRam AWPL Hub branding, favicon fallbacks and install manifest are available", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const response = await page.goto("./");
  expect(await response?.text()).toContain('data-testid="startup-glow-overlay"');
  const homeBrand = page.getByRole("link", { name: "HariRam AWPL Hub home" });
  await expect(homeBrand).toBeVisible();
  await expect(homeBrand.getByText("HR Wellness", { exact: true })).toBeVisible();
  await expect(page.getByTestId("hariram-brand-mark")).toHaveCount(2);
  const startupGlow = page.getByTestId("startup-glow-overlay");
  await expect(startupGlow).toBeVisible();
  const startupCopy = startupGlow.locator(".startup-glow-copy__script");
  await expect(startupCopy).toHaveText("HariRam Prajapat AWPL Store");
  await expect(startupGlow).not.toContainText(/morph(ing)?/i);
  expect(await startupCopy.evaluate((node) => getComputedStyle(node).fontFamily)).toContain("cursive");
  await expect(startupGlow).toBeHidden({ timeout: 2000 });

  const base = new URL(page.url());
  for (const asset of ["favicon.svg", "favicon-16x16.png", "favicon-32x32.png", "apple-touch-icon.png", "icon-192x192.png", "icon-512x512.png", "site.webmanifest"]) {
    const response = await request.get(new URL(asset, base).toString());
    expect(response.status(), asset + " HTTP status").toBe(200);
  }
  const manifest = await request.get(new URL("site.webmanifest", base).toString());
  await expect(manifest).toBeOK();
  expect(await manifest.json()).toMatchObject({ name: "HariRam AWPL Hub", short_name: "HR Wellness" });
});

test("startup splash is session-gated and product navigation uses a clean loader", async ({ page }) => {
  await page.addInitScript(() => window.sessionStorage.clear());
  await page.goto("./");
  const startupGlow = page.getByTestId("startup-glow-overlay");
  await expect(startupGlow).toBeVisible();
  await expect(startupGlow).toContainText("HariRam Prajapat AWPL Store");
  await expect(startupGlow).not.toContainText(/morph(ing)?/i);
  await expect(startupGlow).toBeHidden({ timeout: 2000 });

  const productLink = page.locator('a[href*="/product/"]').first();
  await expect(productLink).toBeVisible();
  const started = Date.now();
  await productLink.click();

  const loader = page.getByTestId("pubg-brand-loader");
  await expect(loader).toBeVisible();
  await expect(loader.getByTestId("pubg-brand-loader-halo")).toHaveCount(0);
  await expect(page.getByTestId("startup-glow-overlay")).toBeHidden();
  await expect(page).toHaveURL(/\/product\/[^/]+\/?$/);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await expect(loader).toBeHidden({ timeout: 3000 });
  expect(Date.now() - started).toBeGreaterThanOrEqual(500);

  await page.reload();
  await expect(page.getByTestId("startup-glow-overlay")).toBeHidden();
});

test("navigation loader keeps reduced-motion behavior without a morph halo", async ({ page }) => {
  await page.addInitScript(() => window.sessionStorage.setItem("hari-ram-startup-glow-seen-v3", "1"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const productLink = page.locator('a[href*="/product/"]').first();
  // Let the document-level navigation loader capture the anchor click, then
  // cancel the browser navigation at the target so reduced-motion styles can
  // be asserted without racing the route transition.
  await productLink.evaluate((element) => {
    element.addEventListener("click", (event) => event.preventDefault(), { once: true, capture: true });
  });
  await productLink.click();

  const loader = page.getByTestId("pubg-brand-loader");
  await expect(loader).toBeVisible();
  await expect(loader.getByTestId("pubg-brand-loader-ring")).toHaveCSS("animation-name", "none");
  await expect(loader.getByTestId("pubg-brand-loader-halo")).toHaveCount(0);
  await expect(page.getByTestId("startup-glow-overlay")).toBeHidden();
});

test("Account drawer contains About, Privacy, Product Information, version and release links", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByTestId("startup-glow-overlay")).toBeHidden({ timeout: 2000 });
  await page.getByTestId("open-account-sidebar").click();

  const drawer = page.getByTestId("account-sidebar-drawer");
  const section = drawer.getByTestId("drawer-about-version");
  await expect(section).toBeVisible();
  await expect(section.getByTestId("drawer-about-link")).toHaveAttribute("href", /\/about\//);
  await expect(section.getByTestId("drawer-privacy-link")).toHaveAttribute("href", /\/privacy\//);
  await expect(section.getByTestId("drawer-product-information-link")).toHaveAttribute("href", /\/product-disclaimer\//);
  await expect(section.getByTestId("drawer-app-version")).toContainText("1.12.0");
  await expect(section.getByTestId("drawer-build-info")).toContainText("GitHub Pages");
  await expect(section.getByTestId("drawer-latest-apk-release")).toHaveAttribute("href", "https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest");
  await expect(page.getByText(/Independent catalogue and order-enquiry storefront/)).toHaveCount(0);
});
