import { expect, test } from "@playwright/test";

test("cart creates separate English and Hindi WhatsApp enquiry messages", async ({ page }) => {
  await page.addInitScript(() => {
    const product = {
      id: "demo-product",
      name: "DEMO PRODUCT",
      nameHi: "डेमो उत्पाद",
      category: "Home Care",
      mrp: 120,
      qty: "100 ML",
      brand: null,
      subcategory: null,
      description: null,
      descriptionHi: "",
      ingredients: null,
      image: null,
      imageStatus: "MISSING",
      status: "VERIFIED",
      availability: "UNKNOWN",
      priceEvidence: { sourceLabel: null, sourceUrl: null, checkedAt: null },
      productSource: { sourceLabel: null, sourceUrl: null, checkedAt: null },
      lastVerifiedAt: null
    };

    localStorage.setItem("hari-ram-awpl-store", JSON.stringify({
      state: {
        cart: [{ product, quantity: 2 }],
        user: { name: "Test Customer", phone: "9876543210", address: "Jaipur" },
        wishlistIds: []
      },
      version: 4
    }));

    const browserWindow = window as Window & { __lastWhatsAppUrl?: string };
    browserWindow.__lastWhatsAppUrl = "";
    window.open = ((url?: string | URL) => {
      browserWindow.__lastWhatsAppUrl = String(url ?? "");
      return null;
    }) as typeof window.open;
  });

  await page.goto("cart/");
  const hindiUiButton = page.locator(".language-switcher button").nth(1);
  await hindiUiButton.click();
  await expect(hindiUiButton).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("DEMO PRODUCT", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "अंग्रेज़ी में भेजें" }).click();
  const englishUrl = await page.evaluate(() =>
    (window as Window & { __lastWhatsAppUrl?: string }).__lastWhatsAppUrl ?? ""
  );
  const englishMessage = new URL(englishUrl).searchParams.get("text") ?? "";
  expect(englishMessage).toContain("Product Enquiry");
  expect(englishMessage).toContain("DEMO PRODUCT");
  expect(englishMessage).toContain("100 ML");
  expect(englishMessage).toContain("Total listed MRP");
  expect(englishMessage).toContain("Test Customer");
  expect(englishMessage).toContain("enquiry only, not an order acceptance");

  await page.getByRole("button", { name: "हिंदी में भेजें" }).click();
  const hindiUrl = await page.evaluate(() =>
    (window as Window & { __lastWhatsAppUrl?: string }).__lastWhatsAppUrl ?? ""
  );
  const hindiMessage = new URL(hindiUrl).searchParams.get("text") ?? "";
  expect(hindiMessage).toContain("उत्पाद पूछताछ");
  expect(hindiMessage).toContain("DEMO PRODUCT");
  expect(hindiMessage).not.toContain("डेमो उत्पाद");
  expect(hindiMessage).toContain("१०० मिलीलीटर");
  expect(hindiMessage).toContain("कुल सूचीबद्ध एमआरपी");
  expect(hindiMessage).toContain("Test Customer");
  expect(hindiMessage).toContain("यह संदेश केवल पूछताछ है");
});
