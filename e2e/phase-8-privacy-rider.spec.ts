import { expect, test } from "@playwright/test";
import { seedCustomerSession, seedDealerSession } from "./helpers/auth";

const APP = "/hari-ram-awpl-store";
const PRODUCT_ID = "awpl-apparels-asclepius-women-saree-crape";

async function addProductAndProfile(page: import("@playwright/test").Page) {
  await seedCustomerSession(page);
  await page.goto(APP + "/product/" + PRODUCT_ID + "/");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.goto(APP + "/profile/");
  await page.locator("#profile-name").fill("Phase Eight Demo Customer");
  await page.locator("#profile-phone").fill("9876501122");
  await page.locator("#profile-address").fill("Sikar, Rajasthan 332001");
  await page.getByRole("button", { name: "Save details", exact: true }).click();
}

async function captureWhatsApp(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    const target = window as Window & { __openedWhatsApp?: string[] };
    target.__openedWhatsApp = [];
    window.open = ((url?: string | URL) => {
      target.__openedWhatsApp?.push(String(url ?? ""));
      return null;
    }) as typeof window.open;
  });
}

async function getWhatsAppMessages(page: import("@playwright/test").Page) {
  return page.evaluate(() =>
    ((window as Window & { __openedWhatsApp?: string[] }).__openedWhatsApp ?? [])
      .filter((url) => url.startsWith("https://wa.me/"))
      .map((url) => new URL(url).searchParams.get("text") ?? ""),
  );
}

function dashboardOrder(orderCode: string, customerName: string) {
  const now = new Date().toISOString();
  return {
    id: "phase8-" + orderCode.toLowerCase(),
    order_code: orderCode,
    customer_id: null,
    customer_name: customerName,
    customer_phone: "9876501122",
    delivery_address: "Sikar, Rajasthan 332001",
    store_id: null,
    store_name: null,
    mrp_total: 350,
    status: "ready_for_pickup",
    language: "en",
    notes: "Demo Phase 8 delivery test.",
    delivery_provider: "manual",
    created_at: now,
    updated_at: now,
    order_items: [
      {
        id: "item-" + orderCode,
        order_id: "phase8-" + orderCode.toLowerCase(),
        product_id: "phase8-demo-sku",
        product_name: "Demo verified product",
        pack_size: "1 pack",
        qty: 1,
        unit_mrp: 350,
      },
    ],
    order_status_history: [],
    mode: "demo",
  };
}

test("seller destination is not rendered as visible phone text on public routes", async ({ page }) => {
  const routes = [APP + "/", APP + "/cart/", APP + "/orders/"];
  const phoneLike = /(?:\+?91[-\s]?)?[6-9][0-9]{9}/;

  for (const route of routes) {
    await page.goto(route);
    const visibleText = await page.locator("body").innerText();
    expect(visibleText).not.toMatch(phoneLike);
  }
});

test("English and Hindi selector changes the generated WhatsApp message payload", async ({ page }) => {
  await captureWhatsApp(page);
  await addProductAndProfile(page);
  await page.goto(APP + "/cart/");

  await expect(page.getByTestId("whatsapp-language-toggle")).toBeVisible();
  await page.getByTestId("whatsapp-language-en").click();
  await page.getByTestId("address-tag-shop").click();
  await page.getByTestId("address-landmark-input").fill("Behind City School");
  await page.getByTestId("send-order-whatsapp").click();
  await expect(page).toHaveURL(/\/orders\/\?code=AWPL-[A-Z0-9]{6}/);

  let messages = await getWhatsAppMessages(page);
  expect(messages.length).toBeGreaterThan(0);
  const whatsappLinks = await page.evaluate(() =>
    ((window as Window & { __openedWhatsApp?: string[] }).__openedWhatsApp ?? [])
      .filter((url) => url.startsWith("https://wa.me/")),
  );
  expect(whatsappLinks.length).toBeGreaterThan(0);
  expect(whatsappLinks.every((url) => new URL(url).pathname === "/")).toBeTruthy();
  expect(messages[messages.length - 1]).toContain("Payment: Cash on Delivery (Direct to Seller)");
  expect(messages[messages.length - 1]).toContain("Sikar, Rajasthan (PIN prefix 332)");
  expect(messages[messages.length - 1]).toContain("Address: Sikar, Rajasthan 332001");
  expect(messages[messages.length - 1]).toContain("Landmark: Behind City School");
  expect(messages[messages.length - 1]).toMatch(/AWPL-[A-Z0-9]{6}/);
  expect(messages[messages.length - 1]).toContain("Total (MRP)");

  await page.goto(APP + "/cart/");
  await page.getByTestId("whatsapp-language-hi").click();
  await page.getByTestId("send-order-whatsapp").click();
  await expect(page).toHaveURL(/\/orders\/\?code=AWPL-[A-Z0-9]{6}/);

  messages = await getWhatsAppMessages(page);
  const hindiMessage = messages[messages.length - 1] ?? "";
  expect(hindiMessage).toContain("सीकर, राजस्थान (332 PIN से शुरू)");
  expect(hindiMessage).toContain("पते का प्रकार: दुकान");
  expect(hindiMessage).toContain("लैंडमार्क: Behind City School");
  expect(hindiMessage).toContain("कुल (एमआरपी)");
  expect(hindiMessage).toContain("Cash on Delivery (Direct to Seller)");
  expect(hindiMessage).toMatch(/AWPL-[A-Z0-9]{6}/);
});

test("dealer rider form has only three fields and self-delivery dispatches without rider data", async ({ page }) => {
  await seedDealerSession(page);
  await page.addInitScript(({ orders }) => {
    localStorage.setItem("hari-ram-store-dashboard-demo-v1", JSON.stringify(orders));
    localStorage.setItem("hari-ram-orders-v1", "[]");
  }, {
    orders: [
      dashboardOrder("AWPL-P8RIDER", "Phase Eight Rider Customer"),
      dashboardOrder("AWPL-P8SELF", "Phase Eight Self Delivery Customer"),
    ],
  });

  await page.goto(APP + "/store-dashboard/");
  await expect(page.getByTestId("dealer-dashboard-mode-switch")).toBeVisible();

  const riderOrder = page.getByTestId("dashboard-order").filter({ hasText: "AWPL-P8RIDER" });
  const riderForm = riderOrder.getByTestId("rider-assignment-form");
  const inputs = riderForm.locator("input");
  await expect(inputs).toHaveCount(3);
  await expect(inputs.nth(0)).toHaveAttribute("name", "name");
  await expect(inputs.nth(1)).toHaveAttribute("name", "phone");
  await expect(inputs.nth(2)).toHaveAttribute("name", "vehicle_number");
  await inputs.nth(0).fill("Demo Rider");
  await inputs.nth(1).fill("9876501123");
  await inputs.nth(2).fill("RJ23 AB 1234");
  await riderForm.getByRole("button", { name: "Assign Rider", exact: true }).click();
  const markRiderOut = riderOrder.getByRole("button", { name: "Mark Out for Delivery", exact: true });
  await expect(markRiderOut).toBeVisible();
  await markRiderOut.click();
  await expect(riderOrder.getByTestId("order-status")).toContainText("Out for delivery");

  const selfOrder = page.getByTestId("dashboard-order").filter({ hasText: "AWPL-P8SELF" });
  await expect(selfOrder.getByTestId("rider-assignment-form")).toBeVisible();
  await selfOrder.getByTestId("self-delivery-toggle").click();
  await expect(selfOrder.getByTestId("order-status")).toContainText("Out for delivery");
  await expect(selfOrder.getByTestId("self-delivery-active")).toContainText("Seller self-delivery is in progress");
  await expect(selfOrder).not.toContainText("Demo Rider");
});
