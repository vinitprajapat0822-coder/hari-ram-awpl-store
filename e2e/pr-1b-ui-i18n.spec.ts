import { expect, test } from "@playwright/test";
import { seedCustomerSession } from "./helpers/auth";

const APP = "/hari-ram-awpl-store";
const PRODUCT_ID = "awpl-apparels-asclepius-women-saree-crape";

test("English/Hindi toggle works on home, product detail and cart", async ({ page }) => {
  await seedCustomerSession(page);
  await page.setViewportSize({ width: 375, height: 812 });
  const routes = [APP + "/", APP + "/product/" + PRODUCT_ID + "/", APP + "/cart/"];
  for (const route of routes) {
    await page.goto(route);
    const languageButtons = page.locator(".language-switcher button");
    await expect(languageButtons).toHaveCount(2);
    await languageButtons.nth(1).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await languageButtons.nth(0).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  }
});

test("saved language survives reload without hydration mismatch", async ({ page }) => {
  const hydrationErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|did not match|server html/i.test(message.text())) hydrationErrors.push(message.text());
  });
  page.on("pageerror", (error) => {
    if (/hydration|did not match|server html/i.test(error.message)) hydrationErrors.push(error.message);
  });
  await page.goto(APP + "/");
  await page.locator(".language-switcher button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("lang"))).toBe("hi");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("lang"))).toBe("hi");
  expect(hydrationErrors).toEqual([]);
});

test("WhatsApp enquiry language is independent and both disclaimers are included", async ({ page }) => {
  await seedCustomerSession(page);
  await page.addInitScript(() => {
    const exposedWindow = window as Window & { __openedWhatsApp?: string[] };
    exposedWindow.__openedWhatsApp = [];
    window.open = ((url?: string | URL) => {
      exposedWindow.__openedWhatsApp?.push(String(url ?? ""));
      return null;
    }) as typeof window.open;
  });
  await page.goto(APP + "/product/" + PRODUCT_ID + "/");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.goto(APP + "/profile/");
  await page.locator("#profile-name").fill("Test Customer");
  await page.locator("#profile-phone").fill("9876543210");
  await page.locator("#profile-address").fill("Sikar, Rajasthan 332001");
  await page.getByRole("button", { name: "Save details", exact: true }).click();
  await page.goto(APP + "/cart/");
  const whatsappLanguage = page.getByRole("group", { name: "WhatsApp message language" });
  await expect(whatsappLanguage).toBeVisible();
  await whatsappLanguage.getByRole("button", { name: "Hindi", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByTestId("send-order-whatsapp").click();
  await expect(page).toHaveURL(/\\/orders\\/\\?code=AWPL-[A-Z0-9]{6}/);
  await expect.poll(() => page.evaluate(() =>
    ((window as Window & { __openedWhatsApp?: string[] }).__openedWhatsApp ?? []).some((url) => url.startsWith("https://wa.me/"))
  )).toBe(true);
  const hindiMessage = await page.evaluate(() => {
    const raw = ((window as Window & { __openedWhatsApp?: string[] }).__openedWhatsApp ?? []).find((url) => url.startsWith("https://wa.me/"));
    return raw ? new URL(raw).searchParams.get("text") : null;
  });
  expect(hindiMessage).toContain("नोट: यह केवल एक पूछताछ है, ऑर्डर की स्वीकृति नहीं।");
  await page.goto(APP + "/cart/");
  await whatsappLanguage.getByRole("button", { name: "English", exact: true }).click();
  await page.getByTestId("send-order-whatsapp").click();
  await expect(page).toHaveURL(/\\/orders\\/\\?code=AWPL-[A-Z0-9]{6}/);
  await expect.poll(() => page.evaluate(() =>
    ((window as Window & { __openedWhatsApp?: string[] }).__openedWhatsApp ?? []).some((url) => url.startsWith("https://wa.me/"))
  )).toBe(true);
  const englishMessage = await page.evaluate(() => {
    const raw = ((window as Window & { __openedWhatsApp?: string[] }).__openedWhatsApp ?? []).find((url) => url.startsWith("https://wa.me/"));
    return raw ? new URL(raw).searchParams.get("text") : null;
  });
  expect(englishMessage).toContain("Note: This is an enquiry only, not order acceptance.");
});

test("375px Hindi storefront has no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/");
  await page.locator(".language-switcher button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document, JSON.stringify(dimensions)).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body, JSON.stringify(dimensions)).toBeLessThanOrEqual(dimensions.viewport);
});
