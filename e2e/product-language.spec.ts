import { expect, test } from "@playwright/test";

const productRoute = "product/awpl-jeeveda-rice-bran-oil-2l/";
const devanagari = /[\u0900-\u097F]/;

test("Hindi mode keeps the canonical English product name and shows Hindi product details", async ({ page }) => {
  await page.goto(productRoute);

  const hindiButton = page.locator(".language-switcher button").nth(1);
  await hindiButton.click();
  await expect(hindiButton).toHaveAttribute("aria-pressed", "true");

  await expect(page.locator("main h1")).toHaveText("JEEVEDA RICE BRAN OIL (2 LTR)");
  await expect(page.locator("main")).toContainText("सामग्री, पोषण संबंधी जानकारी");
  await expect(page.locator("main")).toContainText("२ लीटर");
  await expect(page.locator("main")).toContainText("₹६९९");
  await expect(page.locator("main")).not.toContainText("JEEVEDA चावल के चोकर का तेल");
  const englishButton = page.locator(".language-switcher button").nth(0);
  await englishButton.click();
  await expect(englishButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("main h1")).toHaveText("JEEVEDA RICE BRAN OIL (2 LTR)");
  await expect(page.locator("main")).toContainText("2 LTR");
  await expect(page.locator("main")).toContainText("₹699");
});

test("catalogue product titles remain English while product descriptions switch to Hindi", async ({ page }) => {
  await page.goto("./");

  const hindiButton = page.locator(".language-switcher button").nth(1);
  await hindiButton.click();
  await expect(hindiButton).toHaveAttribute("aria-pressed", "true");

  const firstCard = page.locator('[data-testid="product-grid"] .product-card').first();
  await expect(firstCard.locator("h3")).toBeVisible();
  await expect(firstCard.locator("h3")).not.toContainText(devanagari);
  await expect(firstCard.locator("h3 + p")).toContainText(devanagari);
});

test("Hindi language preference and switcher remain available on information routes", async ({ page }) => {
  await page.goto("about/");

  const hindiButton = page.locator(".language-switcher button").nth(1);
  await hindiButton.click();
  await expect(hindiButton).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("lang"))).toBe("hi");

  for (const route of ["privacy/", "product-disclaimer/", productRoute]) {
    await page.goto(route);
    await expect(page.locator(".language-switcher button").nth(1)).toHaveAttribute("aria-pressed", "true");
  }
});
