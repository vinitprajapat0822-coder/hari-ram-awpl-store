import { expect, test } from "@playwright/test";
import { seedCustomerSession } from "./helpers/auth";
import { isSikarServiceable } from "../src/config/pilot";

const APP = "/hari-ram-awpl-store";
const PRODUCT_ID = "awpl-apparels-asclepius-women-saree-crape";

async function addProductAndProfile(
  page: import("@playwright/test").Page,
  address = "Sikar, Rajasthan 332001",
) {
  await page.goto(APP + "/product/" + PRODUCT_ID + "/");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.goto(APP + "/profile/");
  await page.locator("#profile-name").fill("Phase Seven Demo Customer");
  await page.locator("#profile-phone").fill("9876543210");
  await page.locator("#profile-address").fill(address);
  await page.getByRole("button", { name: "Save details", exact: true }).click();
}

async function captureWhatsAppWindows(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    const target = window as Window & { __openedOrderLinks?: string[] };
    target.__openedOrderLinks = [];
    window.open = ((url?: string | URL) => {
      target.__openedOrderLinks?.push(String(url ?? ""));
      return null;
    }) as typeof window.open;
  });
}

async function capturedMessages(page: import("@playwright/test").Page) {
  const urls = await page.evaluate(() =>
    (window as Window & { __openedOrderLinks?: string[] }).__openedOrderLinks ?? [],
  );
  return urls.filter((url) => url.startsWith("https://wa.me/")).map((url) => {
    try {
      return new URL(url).searchParams.get("text") ?? "";
    } catch {
      return "";
    }
  });
}

test("Sikar serviceability matches city, Hindi district and 332 PIN prefix only", () => {
  expect(isSikarServiceable("Sikar, Rajasthan")).toBe(true);
  expect(isSikarServiceable("सीकर, राजस्थान")).toBe(true);
  expect(isSikarServiceable("332001")).toBe(true);
  expect(isSikarServiceable("Jaipur, Rajasthan 302001")).toBe(false);
  expect(isSikarServiceable("")).toBe(false);
});

test("Cart and order request show COD-only and Sikar service area notices in EN and HI", async ({ page }) => {
  await seedCustomerSession(page);
  await addProductAndProfile(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/cart/");

  const codNotice = page.getByTestId("cart-cod-only-notice");
  await expect(codNotice).toContainText("COD Only");
  await expect(codNotice).toContainText("Cash on Delivery (Direct to Seller)");
  await expect(page.getByTestId("cart-sikar-pilot-notice")).toContainText("Sikar Pilot");
  await expect(page.getByTestId("cart-sikar-pilot-notice")).toContainText("matches the Sikar pilot area");

  const requestNotice = page.getByTestId("order-request-cod-notice");
  await expect(requestNotice).toContainText("COD Only");
  await expect(requestNotice).toContainText("Cash on Delivery (Direct to Seller)");
  await expect(page.getByTestId("order-request-sikar-notice")).toContainText("Sikar pilot area");

  await page.locator(".language-switcher button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(codNotice).toContainText("केवल कैश ऑन डिलीवरी");
  await expect(codNotice).toContainText("सीधे सेलर को भुगतान");
  await expect(page.getByTestId("cart-sikar-pilot-notice")).toContainText("सीकर पायलट");
  await expect(requestNotice).toContainText("कैश ऑन डिलीवरी");
  await expect(page.getByTestId("order-request-sikar-notice")).toContainText("सीकर पायलट क्षेत्र");
});

test("Non-Sikar address gets a polite warning but WhatsApp enquiry remains enabled with COD terms", async ({ page }) => {
  await captureWhatsAppWindows(page);
  await addProductAndProfile(page, "Jaipur, Rajasthan 302001");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/cart/");

  await expect(page.getByTestId("cart-sikar-pilot-notice")).toContainText("currently piloting in Sikar, Rajasthan only");
  const whatsappButton = page.getByRole("button", { name: "Send Order on WhatsApp", exact: true });
  await expect(whatsappButton).toBeEnabled();
  await expect(page.getByRole("button", { name: "Send Order on WhatsApp", exact: true })).toBeEnabled();

  await whatsappButton.click();
  let messages = await capturedMessages(page);
  expect(messages.some((message) => message.includes("Payment: Cash on Delivery (Direct to Seller)"))).toBe(true);

  await page.goto(APP + "/cart/");
  await page.locator(".language-switcher button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByTestId("cart-sikar-pilot-notice")).toContainText("पायलट अभी केवल सीकर");
  await page.getByRole("button", { name: "WhatsApp पर ऑर्डर भेजें", exact: true }).click();
  messages = await capturedMessages(page);
  expect(messages.some((message) => message.includes("Cash on Delivery (Direct to Seller)")
    && message.includes("सीधे सेलर को भुगतान करें"))).toBe(true);

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});

test("Order tracking displays payment method and direct-to-seller COD copy in EN and HI", async ({ page }) => {
  await seedCustomerSession(page);
  await captureWhatsAppWindows(page);
  await addProductAndProfile(page, "Sikar, Rajasthan 332001");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/cart/");
  await page.getByRole("button", { name: "Send Order on WhatsApp", exact: true }).click();

  await expect(page).toHaveURL(/\/orders\/\?code=AWPL-/);
  const payment = page.getByTestId("order-cod-payment-method");
  await expect(payment).toContainText("Payment method");
  await expect(payment).toContainText("COD Only");
  await expect(payment).toContainText("Cash on Delivery (Direct to Seller)");

  await page.locator(".language-switcher button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(payment).toContainText("भुगतान का तरीका");
  await expect(payment).toContainText("केवल कैश ऑन डिलीवरी");
  await expect(payment).toContainText("सीधे सेलर को भुगतान");

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});
