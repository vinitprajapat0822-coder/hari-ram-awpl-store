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
    } else if (width >= 420) {
      expect(dimensions.productColumns).toBe(2);
    } else {
      expect(dimensions.productColumns).toBe(1);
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

test("product card add-to-cart labels stay readable and contained on phone and desktop widths", async ({ page }) => {
  const widths = [320, 360, 375, 390, 430, 600, 1024, 1440];

  await page.goto("./");
  for (const language of ["en", "hi"]) {
    await page.evaluate((value) => window.localStorage.setItem("lang", value), language);

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      const languageButtons = page.locator(".language-switcher button");
      await expect(languageButtons.nth(0)).toHaveAccessibleName(new RegExp(language === "hi" ? "अं" : "EN"));
      await expect(languageButtons.nth(1)).toHaveAccessibleName(new RegExp(language === "hi" ? "हि" : "HI"));

      const grid = page.getByTestId("product-grid");
      const button = grid.locator(".product-card__cart-button:not(:disabled)").first();
      await expect(button, "An orderable product should expose its cart action").toBeVisible();
      const card = button.locator("xpath=..");
      const label = button.locator(".product-card__cart-label");
      await expect(label).toBeVisible();

      const layout = await page.evaluate(() => {
        const button = document.querySelector<HTMLButtonElement>(
          '[data-testid="product-grid"] .product-card__cart-button:not(:disabled)'
        );
        const card = button?.closest("article");
        const label = button?.querySelector<HTMLElement>(".product-card__cart-label");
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
          language: document.documentElement.lang,
          viewport: window.innerWidth,
        };
      });

      expect(layout, "Add-to-cart layout should exist at " + width + "px").not.toBeNull();
      expect(layout!.language).toBe(language);
      expect(layout!.whiteSpace).toBe("nowrap");
      await expect(label).toHaveText(language === "hi" ? "कार्ट में जोड़ें" : "Add to cart");
      expect(layout!.buttonWidth, `Cart button should have room for its label at ${width}px (${language})`).toBeGreaterThanOrEqual(80);
      expect(layout!.buttonLeft).toBeGreaterThanOrEqual(layout!.cardLeft - 1);
      expect(layout!.buttonRight).toBeLessThanOrEqual(layout!.cardRight + 1);
      expect(layout!.buttonScrollWidth).toBeLessThanOrEqual(layout!.buttonWidth + 1);
      expect(layout!.labelScrollWidth).toBeLessThanOrEqual(layout!.labelClientWidth + 1);
      expect(layout!.labelHeight).toBeLessThanOrEqual(layout!.labelLineHeight + 1);
    }
  }
});
