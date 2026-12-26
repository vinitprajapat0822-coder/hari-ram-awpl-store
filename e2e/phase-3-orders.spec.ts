import { expect, test } from "@playwright/test";
import { seedCustomerSession, seedDealerSession } from "./helpers/auth";

const APP = "/hari-ram-awpl-store";
const PRODUCT_ID = "awpl-apparels-asclepius-women-saree-crape";

async function addProductAndProfile(page: import("@playwright/test").Page) {
  await seedCustomerSession(page);
  await page.goto(APP + "/product/" + PRODUCT_ID + "/");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.goto(APP + "/profile/");
  await page.locator("#profile-name").fill("Demo Test Customer");
  await page.locator("#profile-phone").fill("9876543210");
  await page.locator("#profile-address").fill("DEMO ADDRESS, Sikar, Rajasthan 332001");
  await page.getByRole("button", { name: "Save details", exact: true }).click();
}

test("Cart request creates a demo-safe order status record and bilingual WhatsApp enquiry", async ({ page }) => {
  await page.addInitScript(() => {
    const target = window as Window & { __openedOrderLinks?: string[] };
    target.__openedOrderLinks = [];
    window.open = ((url?: string | URL) => {
      target.__openedOrderLinks?.push(String(url ?? ""));
      return null;
    }) as typeof window.open;
  });
  await addProductAndProfile(page);
  await page.goto(APP + "/cart/");
  await expect(page.getByTestId("cart-item-pricing").first().locator("del")).toBeVisible();
  await expect(page.getByTestId("cart-item-pricing").first().locator("strong")).toBeVisible();
  await expect(page.getByTestId("checkout-offer-total")).toBeVisible();
  await expect(page.getByTestId("send-order-whatsapp")).toBeVisible();
  await page.getByTestId("send-order-whatsapp").click();

  await expect(page).toHaveURL(/\/orders\/\?code=AWPL-/);
  await expect(page.getByTestId("tracking-header").getByText("Order request code", { exact: true })).toBeVisible();
  await expect(page.getByText(/^AWPL-[A-Z0-9]{6}$/).first()).toBeVisible();
  await expect(page.getByText("DEMO ONLY. This is a local example", { exact: false })).toBeVisible();
  await expect(page.getByTestId("order-summary-price").locator("del")).toBeVisible();
  await expect(page.getByTestId("receipt-offer-total")).toBeVisible();

  const urls = await page.evaluate(() => (window as Window & { __openedOrderLinks?: string[] }).__openedOrderLinks ?? []);
  expect(urls.some((url) => url.includes("wa.me/"))).toBeTruthy();
  const switcher = page.locator("header .language-switcher button");
  await switcher.nth(1).click();
  await expect(page.getByTestId("tracking-header").getByText("ऑर्डर अनुरोध कोड", { exact: true })).toBeVisible();
  await expect(page.getByText("केवल डेमो। यह स्थानीय उदाहरण है", { exact: false })).toBeVisible();
});

test("Store dashboard demo actions log accept, reject, packed and ready transitions", async ({ page }) => {
  await seedDealerSession(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(APP + "/store-dashboard/");
  await expect(page.getByTestId("dealer-dashboard-mode-switch")).toBeVisible();

  const firstOrder = page.getByTestId("dashboard-order").filter({ hasText: "AWPL-DEMO01" });
  await expect(firstOrder.getByTestId("order-status")).toHaveText("Pending");
  await firstOrder.getByRole("button", { name: "Accept", exact: false }).click();
  await expect(firstOrder.getByTestId("order-status")).toHaveText("Confirmed");
  await firstOrder.getByRole("button", { name: "Mark Packed", exact: false }).click();
  await expect(firstOrder.getByTestId("order-status")).toHaveText("Packed");
  await firstOrder.getByRole("button", { name: "Mark Ready", exact: false }).click();
  await expect(firstOrder.getByTestId("order-status")).toHaveText("Ready for pickup");
  await firstOrder.getByText("Status history", { exact: true }).click();
  await expect(firstOrder).toContainText("Confirmed");
  await expect(firstOrder).toContainText("Packed");
  await expect(firstOrder).toContainText("Ready for pickup");

  const secondOrder = page.getByTestId("dashboard-order").filter({ hasText: "AWPL-DEMO02" });
  await secondOrder.getByRole("button", { name: "Reject", exact: false }).click();
  await expect(secondOrder.getByTestId("order-status")).toHaveText("Cancelled");
});

test("Store dashboard action labels switch between English and Hindi", async ({ page }) => {
  await seedDealerSession(page);
  await page.goto(APP + "/store-dashboard/");
  await expect(page.getByTestId("dealer-dashboard-mode-switch")).toBeVisible();
  const switcher = page.locator("header .language-switcher button");
  await switcher.nth(1).click();

  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { name: "स्टोर ऑर्डर डैशबोर्ड" })).toBeVisible();
  const firstOrder = page.getByTestId("dashboard-order").filter({ hasText: "AWPL-DEMO01" });
  await expect(firstOrder.getByRole("button", { name: "स्वीकार करें", exact: true })).toBeVisible();
  await firstOrder.getByRole("button", { name: "स्वीकार करें", exact: true }).click();
  await expect(firstOrder.getByTestId("order-status")).toHaveText("स्वीकृत");
});
