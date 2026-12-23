import { expect, test } from "@playwright/test";
import { seedCustomerSession, seedDealerSession, TEST_STORE_ID } from "./helpers/auth";

const APP = "/hari-ram-awpl-store";
const PRODUCT_ID = "awpl-apparels-asclepius-women-saree-crape";

async function addProductAndProfile(page: import("@playwright/test").Page) {
  await seedCustomerSession(page);
  await page.goto(APP + "/product/" + PRODUCT_ID + "/");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.goto(APP + "/profile/");
  await page.locator("#profile-name").fill("Phase Seven B Demo Customer");
  await page.locator("#profile-phone").fill("9876543210");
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

async function readWhatsAppMessages(page: import("@playwright/test").Page) {
  return page.evaluate(() =>
    ((window as Window & { __openedWhatsApp?: string[] }).__openedWhatsApp ?? [])
      .filter((url) => url.startsWith("https://wa.me/"))
      .map((url) => new URL(url).searchParams.get("text") ?? ""),
  );
}

function trackingOrder() {
  const now = new Date().toISOString();
  return {
    id: "phase7b-demo-tracking",
    order_code: "AWPL-DEMO71",
    customer_id: null,
    customer_name: "Phase Seven B Demo Customer",
    customer_phone: "9876543210",
    delivery_address: "Sikar, Rajasthan 332001",
    store_id: null,
    store_name: null,
    mrp_total: 800,
    status: "pending",
    language: "en",
    notes: "Address type: shop\nLandmark: Behind City School",
    created_at: now,
    updated_at: now,
    order_items: [
      {
        id: "phase7b-valid-item",
        order_id: "phase7b-demo-tracking",
        product_id: "awpl-home-toshine-detergent-powder",
        product_name: "TOSHINE DETERGENT POWDER",
        pack_size: "1000 GM",
        qty: 2,
        unit_mrp: 350,
      },
      {
        id: "phase7b-stale-item",
        order_id: "phase7b-demo-tracking",
        product_id: "removed-awpl-catalogue-sku",
        product_name: "Removed catalogue SKU",
        pack_size: "Old pack",
        qty: 1,
        unit_mrp: 100,
      },
    ],
    order_status_history: [
      { id: "phase7b-history-1", status: "pending", note: "Demo request", changed_by: null, created_at: now },
    ],
    mode: "demo",
  };
}

function dashboardOrders() {
  const now = Date.now();
  const iso = (hoursAgo: number) => new Date(now - hoursAgo * 60 * 60 * 1000).toISOString();
  const fixture = (
    order_code: string,
    status: "pending" | "out_for_delivery" | "delivered" | "cancelled" | "ready_for_pickup",
    amount: number,
    phone: string,
  ) => ({
    id: "phase7b-" + order_code,
    order_code,
    customer_id: null,
    customer_name: "Demo Customer " + order_code,
    customer_phone: phone,
    delivery_address: "DEMO LOCATION — Sikar",
    store_id: null,
    store_name: "Demo Store",
    mrp_total: amount,
    status,
    language: "en",
    notes: "Landmark: Near City School",
    delivery_provider: "manual",
    created_at: iso(3),
    updated_at: iso(1),
    delivered_at: status === "delivered" ? iso(1) : null,
    order_items: [
      { id: "item-" + order_code, product_id: "demo-sku-" + order_code, product_name: "Demo Product", pack_size: "100 ml", qty: 1, unit_mrp: amount },
    ],
    order_status_history: [],
    mode: "demo" as const,
  });
  return [
    fixture("AWPL-DEMO11", "pending", 500, "9876500001"),
    fixture("AWPL-DEMO12", "out_for_delivery", 300, "9876543210"),
    fixture("AWPL-DEMO13", "delivered", 700, "9876500003"),
    fixture("AWPL-DEMO14", "cancelled", 200, "9876500004"),
    fixture("AWPL-DEMO15", "ready_for_pickup", 250, "9876500005"),
  ];
}

async function seedDashboard(page: import("@playwright/test").Page) {
  await seedDealerSession(page);
  await page.addInitScript(({ orders, storeId }) => {
    localStorage.setItem("hari-ram-store-dashboard-demo-v1", JSON.stringify(orders));
    localStorage.setItem("hari-ram-orders-v1", "[]");
    localStorage.setItem("hari-ram-frequent-riders-v1:" + storeId, JSON.stringify([
      { riderName: "Local Test Rider", riderPhone: "9876543210", vehicleDetails: "Demo scooter" },
    ]));
    const target = window as Window & { __copiedSlip?: string; __printed?: boolean };
    target.__copiedSlip = "";
    target.__printed = false;
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (value: string) => { target.__copiedSlip = value; } },
    });
    window.print = () => { target.__printed = true; };
  }, { orders: dashboardOrders(), storeId: TEST_STORE_ID });
}

test("Cart address type and landmark are saved independently of WhatsApp language", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await addProductAndProfile(page);
  await page.goto(APP + "/cart/");

  await expect(page.getByTestId("address-landmark-composer")).toBeVisible();
  const shopTag = page.getByTestId("address-tag-shop");
  await shopTag.click();
  await expect(shopTag).toHaveAttribute("aria-pressed", "true");
  const landmark = page.getByTestId("address-landmark-input");
  await landmark.fill("Behind City School");
  await expect.poll(() => page.evaluate(() => {
    const raw = localStorage.getItem("hari-ram-address-landmark-draft-v1");
    return raw ? JSON.parse(raw) : null;
  })).toEqual({ addressLabel: "shop", landmark: "Behind City School" });

  const whatsappLanguage = page.getByRole("group", { name: "WhatsApp message language" });
  await expect(whatsappLanguage).toBeVisible();
  await whatsappLanguage.getByRole("button", { name: "Hindi", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(whatsappLanguage.getByRole("button", { name: "Hindi", exact: true })).toHaveAttribute("aria-pressed", "true");
  await whatsappLanguage.getByRole("button", { name: "English", exact: true }).click();
  await expect(whatsappLanguage.getByRole("button", { name: "English", exact: true })).toHaveAttribute("aria-pressed", "true");

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});

test("Order route receipt prints and Quick Reorder restores verified products but skips stale SKUs", async ({ page }) => {
  await seedCustomerSession(page);
  await page.addInitScript((order) => {
    localStorage.setItem("hari-ram-orders-v1", JSON.stringify([order]));
    const target = window as Window & { __printed?: boolean };
    target.__printed = false;
    window.print = () => { target.__printed = true; };
  }, trackingOrder());
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/orders/?code=AWPL-DEMO71");

  const receipt = page.getByTestId("order-summary-receipt");
  await expect(receipt).toBeVisible();
  await expect(receipt).toContainText("AWPL-DEMO71");
  await expect(receipt).toContainText("COD — Direct to Seller");
  await expect(receipt).toContainText("Behind City School");
  await page.getByTestId("receipt-print-button").click();
  expect(await page.evaluate(() => (window as Window & { __printed?: boolean }).__printed)).toBe(true);

  await page.getByTestId("quick-reorder-button").click();
  await expect(page.getByTestId("quick-reorder-feedback")).toContainText("Removed or no-longer-verified items were skipped");

  await page.locator("header .language-switcher button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(receipt).toContainText("ऑर्डर सारांश रसीद");
  await expect(receipt).toContainText("सीधे मुख्य सेलर को भुगतान");

  await page.goto(APP + "/cart/");
  await expect(page.getByText("TOSHINE DETERGENT POWDER", { exact: false })).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});

test("Dealer metrics, status filters, phone suffix search and bilingual labels work", async ({ page }) => {
  await seedDashboard(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/store-dashboard/");

  await expect(page.getByTestId("dealer-dashboard-mode-switch")).toBeVisible();
  await expect(page.getByTestId("dealer-stats-strip")).toBeVisible();
  await expect(page.getByTestId("dealer-stat-pending")).toContainText("1");
  await expect(page.getByTestId("dealer-stat-out")).toContainText("1");
  await expect(page.getByTestId("dealer-stat-delivered")).toContainText("1");
  await expect(page.getByTestId("dealer-stat-expected")).toContainText("1,750");
  await expect(page.getByTestId("dealer-stat-collected")).toContainText("700");

  await page.getByTestId("queue-filter-out_for_delivery").click();
  await expect(page.getByTestId("dashboard-order")).toHaveCount(1);
  await expect(page.getByTestId("dashboard-order")).toContainText("AWPL-DEMO12");
  await page.getByTestId("queue-filter-all").click();

  await page.getByTestId("order-queue-search").fill("3210");
  await expect(page.getByTestId("dashboard-order")).toHaveCount(1);
  await expect(page.getByTestId("dashboard-order")).toContainText("AWPL-DEMO12");
  await page.getByTestId("order-queue-search").fill("");

  await page.locator("header .language-switcher button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByTestId("dealer-stat-pending")).toContainText("1");
  await expect(page.getByTestId("queue-filter-all")).toContainText("सभी");

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});

test("Frequent rider autofill and copy/print dispatch slips work on the ready queue item", async ({ page }) => {
  await seedDashboard(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/store-dashboard/");

  const readyOrder = page.getByTestId("dashboard-order").filter({ hasText: "AWPL-DEMO15" });
  await expect(readyOrder.getByTestId("frequent-rider-picker")).toBeVisible();
  await readyOrder.getByTestId("frequent-rider-option").click();
  const riderForm = readyOrder.getByTestId("rider-assignment-form");
  await expect(riderForm.locator("input").nth(0)).toHaveValue("Local Test Rider");
  await expect(riderForm.locator("input").nth(1)).toHaveValue("9876543210");
  await expect(riderForm.locator("input").nth(2)).toHaveValue("Demo scooter");

  await readyOrder.getByTestId("copy-rider-slip").click();
  await expect(readyOrder.getByTestId("dispatch-slip-feedback")).toContainText("Rider slip copied");
  const copied = await page.evaluate(() => (window as Window & { __copiedSlip?: string }).__copiedSlip ?? "");
  expect(copied).toContain("AWPL-DEMO15");
  expect(copied).toContain("Demo Customer AWPL-DEMO15");
  expect(copied).toContain("9876500005");
  expect(copied).toContain("DEMO LOCATION — Sikar");
  expect(copied).toContain("Landmark: Near City School");
  expect(copied).toContain("COD Amount to collect: ₹250");

  await readyOrder.getByTestId("print-packing-slip").click();
  expect(await page.evaluate(() => (window as Window & { __printed?: boolean }).__printed)).toBe(true);

  await page.locator("header .language-switcher button").nth(1).click();
  await expect(readyOrder.getByTestId("print-packing-slip")).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});
