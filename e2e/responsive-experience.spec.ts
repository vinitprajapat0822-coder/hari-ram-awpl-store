import { expect, test } from "@playwright/test";

const representativeRoutes = [
  "./",
  "category/home-care/",
  "product/awpl-apparels-asclepius-women-saree-crape/",
  "cart/",
  "profile/",
  "wishlist/",
];

test("home page adapts across narrow phones, tablets and wide desktop viewports", async ({ page }) => {
  const widths = [320, 360, 375, 390, 430, 600, 768, 900, 1024, 1280, 1440];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("./");
    await expect(page.locator("main")).toBeVisible();

    const dimensions = await page.evaluate(() => ({
      viewport: window.innerWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      productColumns: getComputedStyle(document.querySelector('[data-testid="product-grid"]')!).gridTemplateColumns
        .split(" ").length,
    }));

    expect(
      Math.max(dimensions.document, dimensions.body),
      "Horizontal overflow at viewport width " + width + "px"
    ).toBeLessThanOrEqual(dimensions.viewport + 1);

    if (width >= 1024) {
      expect(dimensions.productColumns).toBe(4);
    } else if (width >= 600) {
      expect(dimensions.productColumns).toBe(3);
    } else {
      expect(dimensions.productColumns).toBe(2);
    }
  }
});

test("core customer routes remain horizontally contained on phone, tablet and desktop", async ({ page }) => {
  const viewports = [
    { width: 320, height: 720 },
    { width: 768, height: 900 },
    { width: 1440, height: 1000 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const route of representativeRoutes) {
      await page.goto(route);
      await expect(page.locator("main")).toBeVisible();

      const dimensions = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
      }));

      expect(
        Math.max(dimensions.document, dimensions.body),
        "Horizontal overflow on " + route + " at " + viewport.width + "px"
      ).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  }
});

test("initial category centring never scrolls the document vertically", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./");
  await expect(page.locator("#catalogue-categories")).toBeVisible();

  await expect.poll(() => page.evaluate(() => Math.abs(window.scrollY)), { timeout: 1500 }).toBeLessThanOrEqual(1);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("catalogue sorting supports all visible sort modes", async ({ page }) => {
  await page.goto("./");
  const sort = page.getByRole("combobox", { name: "Sort products" });
  await expect(sort).toBeVisible();

  for (const mode of ["recommended", "name-asc", "price-asc", "price-desc"]) {
    await sort.selectOption(mode);
    await expect(sort).toHaveValue(mode);
    await expect(page.getByTestId("product-grid").locator("article").first()).toBeVisible();
  }
});

test("product card add-to-cart controls stay single-line and inside each card on phone and desktop widths", async ({ page }) => {
  const widths = [320, 360, 375, 390, 430, 600, 1024, 1440];

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("./");

    const firstCard = page.getByTestId("product-grid").locator("article").first();
    await expect(firstCard).toBeVisible();
    const button = firstCard.locator(".product-card__cart-button");
    const label = firstCard.locator(".product-card__cart-label");
    await expect(button).toBeVisible();

    const layout = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="product-grid"] article');
      const button = card?.querySelector<HTMLButtonElement>(".product-card__cart-button");
      const label = card?.querySelector<HTMLElement>(".product-card__cart-label");
      if (!card || !button || !label) return null;

      const cardRect = card.getBoundingClientRect();
      const buttonRect = button.getBoundingClientRect();
      const labelStyle = getComputedStyle(label);

      return {
        cardLeft: cardRect.left,
        cardRight: cardRect.right,
        buttonLeft: buttonRect.left,
        buttonRight: buttonRect.right,
        buttonWidth: button.clientWidth,
        buttonScrollWidth: button.scrollWidth,
        labelClientWidth: label.clientWidth,
        labelScrollWidth: label.scrollWidth,
        labelHeight: label.getBoundingClientRect().height,
        labelLineHeight: Number.parseFloat(labelStyle.lineHeight),
        whiteSpace: labelStyle.whiteSpace,
        viewport: window.innerWidth,
      };
    });

    expect(layout, "Add-to-cart layout should exist at " + width + "px").not.toBeNull();
    expect(layout!.whiteSpace).toBe("nowrap");
    expect(layout!.buttonLeft).toBeGreaterThanOrEqual(layout!.cardLeft - 1);
    expect(layout!.buttonRight).toBeLessThanOrEqual(layout!.cardRight + 1);
    expect(layout!.buttonScrollWidth).toBeLessThanOrEqual(layout!.buttonWidth + 1);
    expect(layout!.labelScrollWidth).toBeLessThanOrEqual(layout!.labelClientWidth + 1);
    expect(layout!.labelHeight).toBeLessThanOrEqual(layout!.labelLineHeight + 1);
  }
});
