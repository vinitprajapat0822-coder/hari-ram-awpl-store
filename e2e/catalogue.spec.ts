import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { seedCustomerSession } from "./helpers/auth";

const browserErrors: string[] = [];
const responseErrors: string[] = [];
const APP_ORIGIN = "http://127.0.0.1:3000";

test.beforeEach(async ({ page }) => {
  browserErrors.length = 0;
  responseErrors.length = 0;
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("response", (response) => {
    if (response.status() < 400) return;
    console.log("NETWORK_HTTP_ERROR=" + response.status() + " " + response.url());
    try {
      if (new URL(response.url()).origin === APP_ORIGIN) {
        responseErrors.push(response.status() + " " + response.url());
      }
    } catch {
      responseErrors.push(response.status() + " " + response.url());
    }
  });
});

test.afterEach(async () => {
  console.log("BROWSER_ERRORS=" + JSON.stringify(browserErrors));
  console.log("HTTP_RESPONSE_ERRORS=" + JSON.stringify(responseErrors));
  expect(browserErrors, "Browser console/page errors").toEqual([]);
  expect(responseErrors, "Same-origin HTTP 4xx/5xx responses").toEqual([]);
});

test("homepage presents the product carousel, instant search, categories and clean product grid", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("region", { name: "Featured products" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Search products", exact: true })).toBeVisible();
  const grid = page.getByTestId("product-grid");
  await expect(grid).toBeVisible();
  await expect(grid.locator("article").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Agriculture", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Wellroot", exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Sort products", exact: true })).toBeVisible();
});

test("mobile navigation remains visible and exposes every primary route", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  const dock = page.getByTestId("floating-glass-nav");
  await expect(dock).toBeVisible();
  await expect(dock.getByRole("link")).toHaveCount(4);
  for (const testId of ["glass-nav-home", "glass-nav-products", "glass-nav-orders", "glass-nav-cart"]) {
    await expect(dock.getByTestId(testId)).toBeVisible();
  }
});

test("search filters the paginated catalogue and can be cleared", async ({ page }) => {
  await page.goto("./");
  const search = page.getByRole("combobox", { name: "Search products" });
  await search.fill("TOSHINE DETERGENT POWDER");
  await expect(page.getByRole("group", { name: /TOSHINE DETERGENT POWDER/ })).toBeVisible();
  await expect(page.getByTestId("product-grid").locator("article")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toHaveValue("");
  await expect(page.getByTestId("product-grid").locator("article").first()).toBeVisible();
});

test("search handles a spelling typo and keyboard autocomplete opens the matching SKU", async ({ page }) => {
  await page.goto("./");
  const search = page.getByRole("combobox", { name: "Search products" });
  await search.fill("TOSHINE DETRGENT POWDER");
  await expect(page.getByRole("group", { name: /TOSHINE DETERGENT POWDER/ })).toBeVisible();
  await expect(page.getByTestId("product-grid").locator("article")).toHaveCount(1);

  await search.press("ArrowDown");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/product\/[^/]+\/?$/);
  await expect(page.getByRole("heading", { name: "TOSHINE DETERGENT POWDER", exact: true })).toBeVisible();
});

test("wishlist saves products across reloads and supports removal", async ({ page }) => {
  await seedCustomerSession(page);
  await page.goto("./");
  const search = page.getByRole("combobox", { name: "Search products" });
  await search.fill("TOSHINE DETERGENT POWDER");
  const product = page.getByRole("group", { name: /TOSHINE DETERGENT POWDER/ });
  await expect(product).toBeVisible();
  const save = product.locator("button[aria-pressed]");
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");

  await page.getByTestId("open-account-sidebar").click();
  await page.getByTestId("drawer-wishlist-link").click();
  await expect(page.getByRole("heading", { name: "Wishlist" })).toBeVisible();
  await expect(page.getByTestId("wishlist-grid").getByRole("group", { name: /TOSHINE DETERGENT POWDER/ })).toBeVisible();

  await page.reload();
  const savedProduct = page.getByTestId("wishlist-grid").getByRole("group", { name: /TOSHINE DETERGENT POWDER/ });
  const remove = savedProduct.getByRole("button", { name: /Remove from wishlist/ });
  await expect(remove).toHaveAttribute("aria-pressed", "true");
  await remove.click();
  await expect(page.getByText("Your wishlist is empty")).toBeVisible();
});

test("category filters preserve matching products and held categories stay non-orderable", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Home Care", exact: true }).click();
  await expect(page.getByRole("group", { name: /TOSHINE DETERGENT POWDER/ })).toBeVisible();
  await expect(page.getByTestId("product-grid").locator("article")).toHaveCount(15);

  await page.getByRole("button", { name: "Agriculture", exact: true }).click();
  await expect(page.getByText("Category not enabled for ordering")).toBeVisible();
  await expect(page.getByTestId("product-grid")).toHaveCount(0);
});

test("product detail and cart retain the selected verified SKU", async ({ page }) => {
  await seedCustomerSession(page);
  await page.goto("product/awpl-apparels-asclepius-women-saree-crape/");
  await expect(page.getByRole("heading", { name: "ASCLEPIUS WOMEN SAREE CRAPE", exact: true })).toBeVisible();
  const decrease = page.getByTestId("pdp-quantity-decrease");
  const increase = page.getByTestId("pdp-quantity-increase");
  await expect(page.getByTestId("pdp-quantity-value")).toHaveText("1");
  await expect(decrease).toBeDisabled();
  await increase.click();
  await increase.click();
  await expect(page.getByTestId("pdp-quantity-value")).toHaveText("3");
  const add = page.getByRole("button", { name: "Add to cart", exact: true });
  await expect(add).toBeEnabled();
  await add.click();
  await page.goto("cart/");
  // Wait for the persisted store to hydrate and the selected SKU to render.
  // The empty-state heading "Your cart is waiting" must not satisfy this check.
  await expect(page.getByText("ASCLEPIUS WOMEN SAREE CRAPE", { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole("heading", { name: "Your Cart", exact: true })).toBeVisible();
  await expect(page.getByText("Your cart is waiting", { exact: true })).toHaveCount(0);
  await expect(page.getByText("1 NUMBER", { exact: true })).toBeVisible();
  await expect(page.getByTestId("cart-item-quantity")).toHaveText("3");
});

test("profile route renders labelled delivery fields", async ({ page }) => {
  await seedCustomerSession(page);
  await page.goto("profile/");
  await expect(page.getByRole("heading", { name: "Your Details" })).toBeVisible();
  await expect(page.getByLabel("Full name *")).toBeVisible();
  await expect(page.getByLabel("Mobile Number *")).toBeVisible();
  await expect(page.getByLabel("Delivery Address *")).toBeVisible();
});

test("the navbar uses the current frosted-glass header surface", async ({ page }) => {
  await page.goto("./");
  const surface = page.locator("header .minimal-glass-header__inner");
  await expect(surface).toBeVisible();
  const backdropFilter = await surface.evaluate((element) => getComputedStyle(element).backdropFilter);
  expect(backdropFilter).toContain("blur");
});

test("dedicated category pages render static collections and preserve held-for-review categories", async ({ page }) => {
  await page.goto("category/home-care/");
  await expect(page.getByRole("heading", { level: 1, name: "Home Care" })).toBeVisible();
  await expect(page.getByTestId("category-product-grid").locator("article")).toHaveCount(15);
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://vinitprajapat0822-coder.github.io/hari-ram-awpl-store/category/home-care/");

  await page.goto("category/agriculture/");
  await expect(page.getByRole("heading", { level: 1, name: "Agriculture" })).toBeVisible();
  await expect(page.getByText("Category not enabled for ordering")).toBeVisible();
  await expect(page.getByText(/Official selector counters are not treated as confirmed product records/)).toBeVisible();
  await expect(page.getByTestId("category-product-grid")).toHaveCount(0);
});

test("home, cart, profile, login, reset-password and product pages pass WCAG 2.1 AA axe scan", async ({ page }) => {
  await seedCustomerSession(page);
  const routes = [
    "./",
    "cart/",
    "profile/",
    "login/",
    "reset-password/",
    "product/awpl-apparels-asclepius-women-saree-crape/",
    "category/home-care/",
    "category/agriculture/",
  ];
  for (const route of routes) {
    await page.goto(route);
    await page.waitForTimeout(250);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      results.violations,
      "Accessibility violations on " + route + ": " + JSON.stringify(results.violations.map((item) => ({
        id: item.id,
        impact: item.impact,
        nodes: item.nodes.map((node) => node.target),
      })))
    ).toEqual([]);
  }
});


test("mobile storefront keeps a vertical category rail beside an independent product pane", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");

  const layout = page.getByTestId("catalogue-split-layout");
  const rail = page.getByTestId("catalogue-category-rail");
  const pane = page.getByTestId("catalogue-product-pane");
  await expect(layout).toBeVisible();
  await expect(rail).toBeVisible();
  await expect(pane).toBeVisible();

  const geometry = await page.evaluate(() => {
    const railElement = document.querySelector('[data-testid="catalogue-category-rail"]');
    const paneElement = document.querySelector('[data-testid="catalogue-product-pane"]');
    if (!railElement || !paneElement) throw new Error("Split catalogue panes are missing.");
    const railRect = railElement.getBoundingClientRect();
    const paneRect = paneElement.getBoundingClientRect();
    return {
      sideBySide: paneRect.left >= railRect.right - 1,
      railWidth: railRect.width,
      paneHeight: paneRect.height,
      tabHeights: Array.from(railElement.querySelectorAll("button")).map((button) => button.getBoundingClientRect().height),
    };
  });
  expect(geometry.sideBySide).toBe(true);
  expect(geometry.railWidth).toBeGreaterThanOrEqual(76);
  expect(geometry.paneHeight).toBeGreaterThan(300);
  expect(geometry.tabHeights.length).toBeGreaterThan(1);
  expect(geometry.tabHeights.every((height) => height >= 44)).toBe(true);

  const selected = rail.locator("button[aria-pressed='true']");
  await selected.focus();
  await page.keyboard.press("ArrowDown");
  await expect(rail.locator("button:focus")).toHaveAttribute("aria-pressed", "true");
});

test("category product pane restores its own scroll position when switching categories", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");

  const pane = page.getByTestId("catalogue-product-pane");
  await page.getByRole("button", { name: "Home Care", exact: true }).click();
  await expect(page.getByTestId("product-grid").getByRole("heading", { name: "Home Care", exact: true })).toBeVisible();
  await pane.evaluate((element) => { element.scrollTop = 240; });
  await expect.poll(() => pane.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

  await page.getByTestId("category-tab-all").click();
  await page.getByRole("button", { name: "Home Care", exact: true }).click();
  await expect.poll(() => pane.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});

test("homepage assembly showcase uses local catalogue WebP cutouts and stays static for reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");

  const showcase = page.getByTestId("awpl-scroll-assembly");
  await expect(showcase).toBeVisible();
  await expect(showcase.getByRole("heading", { name: /AWPL product assembly/i })).toBeVisible();
  await expect(showcase.locator(".awpl-scroll-assembly__layer")).toHaveCount(6);
  await expect(showcase.getByText(/not a purchasable kit or bundle/i)).toBeVisible();

  const layers = showcase.locator(".awpl-scroll-assembly__layer");
  await expect(layers.first().locator("img")).toHaveAttribute("loading", "lazy");
  const transforms = await layers.evaluateAll((items) => items.map((item) => getComputedStyle(item).transform));
  expect(transforms.every((transform) => transform === "none")).toBe(true);

  const images = showcase.locator("img");
  for (let index = 0; index < await images.count(); index += 1) {
    const image = images.nth(index);
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  }
});
