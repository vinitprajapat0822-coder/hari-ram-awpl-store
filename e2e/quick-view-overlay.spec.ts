import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { awplProducts } from "../src/data/awpl-products";
import { catalogueCategories, catalogueCollectionCoverage } from "../src/data/catalogue";
import { products } from "../src/data/products";
import { getOfferPrice } from "../src/lib/offer-pricing";
import { getQuickViewRecommendations } from "../src/lib/product-recommendations";
import { seedCustomerSession } from "./helpers/auth";

test("catalogue links open an accessible marketplace PDP overlay with pricing, galleries and disclosures", async ({ page }) => {
  await page.goto("./");
  const productLink = page.locator(".home-product-tile__link").first();
  const productHref = await productLink.getAttribute("href");
  expect(productHref).toBeTruthy();
  await productLink.click();

  const overlay = page.getByTestId("pdp-quick-view-overlay");
  await expect(overlay).toBeVisible();
  await expect(overlay.getByRole("dialog")).toBeVisible();
  await expect(page.getByTestId("pdp-gallery")).toBeVisible();
  await expect(page.getByTestId("quick-view-pricing")).toBeVisible();
  await expect(page.getByTestId("pdp-share")).toBeVisible();
  await expect(page.getByTestId("quick-view-stock")).toHaveCount(0);
  await expect(page.getByTestId("pdp-stock-chip")).toHaveCount(0);
  await expect(overlay.getByText(/stock is not synced|stock is not reserved offline/i)).toHaveCount(0);
  await expect(page.getByTestId("quick-view-specifications")).toBeVisible();
  await expect(page.getByTestId("quick-view-ingredients")).toBeVisible();
  await expect(page.getByTestId("quick-view-directions")).toBeVisible();
  await expect(page.getByTestId("quick-view-review-stats")).toContainText("No verified ratings");
  await expect(page.getByTestId("quick-view-recommendations").getByTestId("quick-view-recommendation").first()).toBeVisible();

  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .include("[data-testid='pdp-quick-view-panel']")
    .analyze();
  expect(accessibility.violations.map((violation) => violation.id)).toEqual([]);

  await expect(page.getByTestId("pdp-share")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByTestId("quick-view-recommendation").last()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByTestId("pdp-share")).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(overlay).toHaveCount(0);
});



test("PRICE_REVIEW_REQUIRED remains in catalogue data but is not rendered in the PDP quick-view or detail badge", async ({ page }) => {
  const reviewProducts = awplProducts.filter((record) => record.status === "PRICE_REVIEW_REQUIRED");
  expect(reviewProducts).toHaveLength(2);
  const oil = reviewProducts.find((record) => record.id === "awpl-jeeveda-rice-bran-oil-2l");
  expect(oil?.status).toBe("PRICE_REVIEW_REQUIRED");

  await page.goto("./");
  const search = page.getByRole("combobox", { name: "Search products" });
  await search.fill("JEEVEDA RICE BRAN OIL (2 LTR)");
  const oilLink = page.locator(".home-product-tile__link").filter({ hasText: "JEEVEDA RICE BRAN OIL (2 LTR)" });
  await expect(oilLink).toHaveCount(1);
  await oilLink.click();

  const panel = page.getByTestId("pdp-quick-view-panel");
  await expect(panel).toBeVisible();
  await expect(panel.getByTestId("quick-view-product-review-notes")).toHaveCount(0);
  await expect(panel.getByText(/price review|required before ordering/i)).toHaveCount(0);
  await expect(panel.getByTestId("quick-view-add-to-cart")).toBeDisabled();

  await page.keyboard.press("Escape");
  await expect(page.getByTestId("pdp-quick-view-overlay")).toHaveCount(0);
  await page.goto("./product/awpl-jeeveda-rice-bran-oil-2l/");
  await expect(page.getByTestId("pdp-product-status-review")).toHaveCount(0);
});

test("nested gallery lightbox consumes Escape without closing the parent quick-view", async ({ page }) => {
  await page.goto("./");
  await page.locator(".home-product-tile__link").first().click();
  const overlay = page.getByTestId("pdp-quick-view-overlay");
  await expect(overlay).toBeVisible();
  await page.getByTestId("pdp-gallery-main").click();
  await expect(page.getByTestId("pdp-gallery-lightbox")).toBeVisible();
  const closeButton = page.getByTestId("pdp-gallery-lightbox-close");
  await expect(closeButton).toBeVisible();
  const closeStyle = await closeButton.evaluate((element) => ({
    zIndex: Number(getComputedStyle(element).zIndex),
    position: getComputedStyle(element).position,
    top: element.getBoundingClientRect().top,
  }));
  expect(closeStyle.zIndex).toBeGreaterThan(200);
  expect(closeStyle.position).toBe("fixed");
  expect(closeStyle.top).toBeGreaterThanOrEqual(0);
  await closeButton.click();
  await expect(page.getByTestId("pdp-gallery-lightbox")).toHaveCount(0);
  await expect(overlay).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(overlay).toHaveCount(0);
});

test("quick-view Add to Cart preserves the selected quantity and official prices", async ({ page }) => {
  await seedCustomerSession(page);
  await page.goto("./");
  const search = page.getByRole("combobox", { name: "Search products" });
  await search.fill("TOSHINE DETERGENT POWDER");
  await expect(page.locator(".home-product-tile__link")).toHaveCount(1);
  await page.locator(".home-product-tile__link").first().click();
  const panel = page.getByTestId("pdp-quick-view-panel");
  await expect(panel).toBeVisible();
  const price = page.getByTestId("quick-view-pricing");
  const values = await price.evaluate((element) => ({
    mrp: Number(element.getAttribute("data-official-mrp")),
    offer: Number(element.getAttribute("data-offer-price")),
  }));
  expect(values.offer).toBeLessThanOrEqual(values.mrp);
  await page.getByTestId("quick-view-quantity-increase").click();
  await expect(page.getByTestId("quick-view-quantity")).toHaveText("2");
  const add = page.getByTestId("quick-view-add-to-cart");
  await expect(add).toBeEnabled();
  await add.click();
  await expect(add).toContainText("Added to cart");
  await page.goto("cart/");
  await expect(page.getByTestId("cart-item-quantity")).toHaveText("2");
});

test("quick-view supports a touch edge-swipe close and reduced-motion preference", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.locator(".home-product-tile__link").first().click();
  const panel = page.getByTestId("pdp-quick-view-panel");
  await expect(panel).toBeVisible();
  await panel.dispatchEvent("pointerdown", {
    pointerType: "touch",
    pointerId: 7,
    isPrimary: true,
    clientX: 2,
    clientY: 360,
  });
  await panel.dispatchEvent("pointerup", {
    pointerType: "touch",
    pointerId: 7,
    isPrimary: true,
    clientX: 150,
    clientY: 362,
  });
  await expect(page.getByTestId("pdp-quick-view-overlay")).toHaveCount(0);
});

test("recommendation selection is shuffled independently for each overlay open", () => {
  const current = products[0];
  const catalogue = products.slice(0, 36);
  const sequenceA = [0.01, 0.87, 0.12, 0.73, 0.25, 0.64, 0.31, 0.94, 0.43, 0.55, 0.18, 0.8, 0.4, 0.6, 0.2, 0.9, 0.3, 0.7, 0.5, 0.1, 0.8, 0.2, 0.6, 0.4, 0.9, 0.1, 0.7, 0.3, 0.5, 0.2, 0.8, 0.4, 0.6, 0.9, 0.1, 0.7];
  const sequenceB = [...sequenceA].reverse();
  let indexA = 0;
  let indexB = 0;
  const firstOpen = getQuickViewRecommendations(current.id, catalogue, 4, () => sequenceA[indexA++ % sequenceA.length]);
  const secondOpen = getQuickViewRecommendations(current.id, catalogue, 4, () => sequenceB[indexB++ % sequenceB.length]);
  expect(firstOpen).toHaveLength(4);
  expect(secondOpen).toHaveLength(4);
  expect(new Set(firstOpen.map((item) => item.id)).size).toBe(4);
  expect(new Set(secondOpen.map((item) => item.id)).size).toBe(4);
  expect(firstOpen.map((item) => item.id)).not.toEqual(secondOpen.map((item) => item.id));
});

test("offline HTML renders the cached 147-SKU catalogue, held flags and NR markers with a retry action", async ({ page }) => {
  const heldCategories = new Set(["wellness", "wellroot", "agriculture", "veterinary"]);
  const nrIds = new Set([
    "awpl-cosmetic-diamond-bomb-highlighter-champagne",
    "awpl-elite-lavender-sunscreen-stick",
    "awpl-herbal-hairdoc-oil-200ml",
  ]);
  const heldCategorySnapshot = catalogueCollectionCoverage
    .filter((item) => item.coverage === "HELD_FOR_REVIEW")
    .map((item) => {
      const category = catalogueCategories.find((entry) => entry.slug === item.slug);
      return {
        slug: item.slug,
        name: category?.name ?? item.slug,
        selectorEntries: item.selectorEntries,
        capturedRows: item.capturedRows,
        coverage: item.coverage,
        orderable: false,
      };
    });
  expect(heldCategorySnapshot.map((item) => item.slug).sort()).toEqual(["agriculture", "veterinary", "wellness", "wellroot"]);

  const snapshotProducts = awplProducts.map((record) => ({
    id: record.id,
    name: record.name,
    nameHi: record.nameHi ?? "",
    category: record.category,
    packSize: record.packSize ?? "",
    mrp: record.mrp as number,
    offerPrice: getOfferPrice(record.mrp as number),
    status: record.status,
    availability: record.availability,
    priceReviewRequired: record.status === "PRICE_REVIEW_REQUIRED",
    heldCategory: heldCategories.has(record.category),
    sourceStatus: nrIds.has(record.id) ? "NR_UNVERIFIED" : "CATALOGUE_SNAPSHOT",
  }));
  expect(snapshotProducts).toHaveLength(147);
  expect(snapshotProducts.filter((record) => record.priceReviewRequired)).toHaveLength(2);
  expect(snapshotProducts.find((record) => record.id === "awpl-jeeveda-rice-bran-oil-2l")?.priceReviewRequired).toBe(true);

  await page.route("**/offline-catalog.json", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ schemaVersion: 1, sourceRecordCount: 147, heldCategories: heldCategorySnapshot, products: snapshotProducts }),
  }));
  await page.goto("/hari-ram-awpl-store/android-offline/offline.html");
  await expect(page.getByRole("heading", { name: "Saved catalogue" })).toBeVisible();
  await expect(page.locator("#offline-note")).toContainText("147 saved SKUs");
  await expect(page.getByTestId("offline-product-list")).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Search saved products" });
  await search.fill("DIAMOND BOMB");
  await expect(page.getByText("Source unverified")).toBeVisible();

  await search.fill("JEEVEDA RICE BRAN OIL (2 LTR)");
  const oilCard = page.getByTestId("offline-product-list").locator(".product-card").filter({ hasText: "JEEVEDA RICE BRAN OIL (2 LTR)" });
  await expect(oilCard).toBeVisible();
  await expect(oilCard.getByText("Price review required")).toHaveCount(0);
  await expect(oilCard.locator(".product-price")).toContainText("MRP ₹699");
  await expect(oilCard.locator(".product-price")).toContainText("₹671");

  const heldPanel = page.getByTestId("offline-held-categories");
  await expect(heldPanel.getByText("Wellness")).toBeVisible();
  await expect(heldPanel.getByText("Wellroot")).toBeVisible();
  await expect(heldPanel.getByText("Agriculture")).toBeVisible();
  await expect(heldPanel.getByText("Veterinary")).toBeVisible();
  await expect(heldPanel.getByText("48 selector entries · 0 captured rows")).toBeVisible();
  await expect(heldPanel.getByText("47 selector entries · 0 captured rows")).toBeVisible();
  await expect(heldPanel.getByText("Held for review · not orderable").first()).toBeVisible();

  await page.route("https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/", (route) => route.fulfill({
    status: 200,
    contentType: "text/html",
    body: "<!doctype html><title>Live reconnected</title><h1>Live reconnected</h1>",
  }));
  await page.getByRole("button", { name: "Retry connection" }).click();
  await expect(page.getByRole("heading", { name: "Live reconnected" })).toBeVisible();
});

test("3D preview is opt-in inside the PDP tab and falls back to untouched original product WebP", async ({ page }) => {
  let threeRequests = 0;
  await page.route("https://esm.sh/three@0.152.2", (route) => { threeRequests += 1; return route.abort(); });
  await page.goto("./");
  const firstProductHref = await page.locator(".home-product-tile__link").first().getAttribute("href");
  expect(firstProductHref).toBeTruthy();
  await page.goto(firstProductHref!);
  const threeTab = page.getByRole("tab", { name: "3D View" });
  await threeTab.scrollIntoViewIfNeeded();
  await expect.poll(() => threeRequests).toBe(0);
  await threeTab.click();
  await expect(page.getByTestId("pdp-3d-tab")).toBeVisible();
  await page.getByTestId("open-3d-preview").click();
  await expect.poll(() => threeRequests).toBe(1);
  const modal = page.getByTestId("product-3d-showcase");
  await expect(modal).toBeVisible();
  await expect.poll(() => threeRequests).toBe(1);
  await expect(page.getByTestId("product-3d-fallback-image")).toBeVisible();
  const accessibility = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .include("[data-testid='product-3d-showcase']")
    .analyze();
  expect(accessibility.violations.map((violation) => violation.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(page.getByTestId("pdp-3d-tab")).toBeVisible();
});
