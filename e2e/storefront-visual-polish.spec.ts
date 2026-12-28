import { expect, test } from "@playwright/test";
import { seedCustomerSession } from "./helpers/auth";

test("category split rail filters the active catalogue collection", async ({ page }) => {
  await page.goto("./");
  const layout = page.getByTestId("catalogue-split-layout");
  const rail = page.getByTestId("catalogue-category-rail");
  await expect(layout).toBeVisible();
  await expect(rail).toBeVisible();
  await expect(rail.locator(".category-surfer__chip").first()).toBeVisible();
  const homeCare = rail.getByRole("button", { name: "Home Care", exact: true });
  await homeCare.click();
  await expect(homeCare).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".catalogue-collection__title h2")).toHaveText("Home Care");
  await expect(page.getByTestId("product-grid")).toBeVisible();
});

test("empty-cart glide preview does not mutate cart or order state", async ({ page }) => {
  await seedCustomerSession(page);
  await page.addInitScript(() => localStorage.removeItem("hari-ram-awpl-store"));
  await page.goto("cart/");
  const preview = page.getByTestId("empty-cart-visual-preview");
  await expect(preview).toBeVisible();
  await expect(page.getByTestId("cart-item-card")).toHaveCount(0);

  const readCart = () => page.evaluate(() => {
    const raw = window.localStorage.getItem("hari-ram-awpl-store");
    if (!raw) return "[]";
    try {
      const envelope = JSON.parse(raw) as { state?: { cart?: unknown[] } };
      return JSON.stringify(envelope.state?.cart ?? []);
    } catch {
      return "invalid";
    }
  });

  const before = await readCart();
  await page.waitForTimeout(2400);
  const after = await readCart();
  expect(after).toBe(before);
  await expect(page.getByTestId("cart-item-card")).toHaveCount(0);
  await expect(page.getByTestId("cart-pilot-notices")).toHaveCount(0);
});

test("account drawer uses distinct non-accordion sections", async ({ page }) => {
  await page.goto("./");
  await page.getByTestId("open-account-sidebar").click();
  const drawer = page.getByTestId("account-sidebar-drawer");
  await expect(drawer).toBeVisible();
  await expect(drawer.getByTestId("drawer-account-section")).toBeVisible();
  await expect(drawer.getByTestId("drawer-orders-section")).toBeVisible();
  await expect(drawer.getByTestId("drawer-help-section")).toBeVisible();
  await expect(drawer.getByTestId("drawer-legal-section")).toBeVisible();
  await expect(drawer.getByTestId("drawer-app-info-section")).toBeVisible();
  await expect(drawer.locator("details, [role=tablist], [aria-expanded]")).toHaveCount(0);
  await expect(drawer.getByTestId("drawer-help-faq-cards").locator("article")).toHaveCount(2);
  await expect(drawer.getByTestId("drawer-help-faq-assistant")).toHaveCount(0);
  await expect(drawer.getByTestId("drawer-settings-link")).toBeVisible();
  await expect(drawer.getByTestId("drawer-terms-link")).toBeVisible();
  await expect(drawer.getByTestId("drawer-licenses-link")).toBeVisible();
});

test("product cards and full product details have no stock-synchronization UI or photo-count chrome", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByTestId("home-image-count")).toHaveCount(0);
  await expect(page.getByTestId("home-quick-view-badge")).toHaveCount(0);
  const productLink = page.locator(".home-product-tile__link").first();
  const href = await productLink.getAttribute("href");
  expect(href).toBeTruthy();
  await page.goto(href!);
  await expect(page.getByTestId("pdp-gallery")).toBeVisible();
  await expect(page.getByText(/Stock is not synced|Stock status|Units remaining/i)).toHaveCount(0);
  await expect(page.getByText(/offline stock reservation|stock is not reserved offline/i)).toHaveCount(0);
});

test("manual reduced-motion preference disables category scroll animation and empty-cart movement", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("hr-reduced-motion", "true"));
  await page.goto("./");
  await expect(page.locator("html")).toHaveAttribute("data-reduced-motion", "true");
  const firstCategory = page.getByTestId("catalogue-category-rail").getByRole("button", { name: "Home Care", exact: true });
  await firstCategory.click();
  await expect(firstCategory).toHaveAttribute("aria-pressed", "true");
  await seedCustomerSession(page);
  await page.goto("cart/");
  await expect(page.getByTestId("empty-cart-visual-preview")).toBeVisible();
  await expect(page.getByTestId("empty-cart-visual-preview")).toHaveAttribute("data-reduced-motion", "true");
});
