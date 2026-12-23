import { expect, test } from "@playwright/test";
import { seedCustomerSession } from "./helpers/auth";

const APP = "/hari-ram-awpl-store";
const ACTIVE_CODE = "AWPL-DEMO01";
const CANCELLED_CODE = "AWPL-DEMO02";

function demoOrder(orderCode: string, status: "packed" | "cancelled") {
  const now = "2026-12-22T04:00:00.000Z";
  const history = [
    { id: "history-pending", status: "pending", note: "Demo order request", created_at: now },
    ...(status === "packed"
      ? [
          { id: "history-confirmed", status: "confirmed", note: "Demo confirmation", created_at: "2026-12-22T04:05:00.000Z" },
          { id: "history-packed", status: "packed", note: "Demo packed", created_at: "2026-12-22T04:10:00.000Z" },
        ]
      : [{ id: "history-cancelled", status: "cancelled", note: "Demo cancelled", created_at: "2026-12-22T04:05:00.000Z" }]),
  ];
  return {
    id: "demo-" + orderCode.toLowerCase(),
    order_code: orderCode,
    customer_id: null,
    customer_name: "Demo Test Customer",
    customer_phone: "9876543210",
    delivery_address: "DEMO ADDRESS, Jaipur",
    store_id: null,
    store_name: null,
    mrp_total: 499,
    status,
    language: "en",
    notes: "DEMO ONLY — no real order or stock reservation.",
    created_at: now,
    updated_at: "2026-12-22T04:10:00.000Z",
    order_items: [{
      id: "item-demo",
      product_id: "awpl-apparels-asclepius-women-saree-crape",
      product_name: "Asclepius Women Saree Crape",
      pack_size: "1 unit",
      qty: 1,
      unit_mrp: 499,
    }],
    order_status_history: history,
    mode: "demo",
  };
}

async function seedDemoOrder(page: import("@playwright/test").Page, order: ReturnType<typeof demoOrder>) {
  await seedCustomerSession(page);
  await page.addInitScript((value) => {
    window.localStorage.setItem("hari-ram-orders-v1", JSON.stringify([value]));
    window.localStorage.setItem("lang", "en");
  }, order);
}

test("active demo tracking renders all six timeline stages and order details", async ({ page }) => {
  await seedDemoOrder(page, demoOrder(ACTIVE_CODE, "packed"));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/orders/?code=" + ACTIVE_CODE);

  await expect(page.getByTestId("tracking-header")).toBeVisible();
  await expect(page.getByTestId("tracking-status")).toHaveText("Packed");
  for (const status of ["pending", "confirmed", "packed", "ready_for_pickup", "out_for_delivery", "delivered"]) {
    await expect(page.getByTestId("timeline-step-" + status)).toBeVisible();
  }
  await expect(page.getByText("Asclepius Women Saree Crape").last()).toBeVisible();
  await expect(page.getByText("DEMO ADDRESS, Jaipur").last()).toBeVisible();
  await expect(page.getByTestId("tracking-header")).toContainText("No store has accepted this request");
  await expect(page.getByText("DEMO ONLY", { exact: false }).first()).toBeVisible();
});

test("cancelled demo orders show a distinct cancellation state", async ({ page }) => {
  await seedDemoOrder(page, demoOrder(CANCELLED_CODE, "cancelled"));
  await page.goto(APP + "/orders/?code=" + CANCELLED_CODE);
  await expect(page.getByTestId("tracking-status")).toHaveText("Cancelled");
  await expect(page.getByTestId("timeline-cancelled")).toBeVisible();
  await expect(page.getByTestId("timeline-cancelled")).toContainText("This order request was cancelled");
});

test("tracking page switches EN and HI and exposes support/share links", async ({ page, context }) => {
  await seedDemoOrder(page, demoOrder(ACTIVE_CODE, "packed"));
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto(APP + "/orders/?code=" + ACTIVE_CODE);

  const support = page.getByTestId("tracking-support");
  await expect(support).toHaveAttribute("href", /wa\.me\//);
  expect(decodeURIComponent(await support.getAttribute("href") ?? "")).toContain(ACTIVE_CODE);

  await page.getByRole("button", { name: "Share tracking link", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Tracking link copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(ACTIVE_CODE);

  await page.getByRole("banner").getByRole("group", { name: "Language" }).getByRole("button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("heading", { name: "ऑर्डर की स्थिति" })).toBeVisible();
  await expect(page.getByRole("button", { name: "ट्रैकिंग लिंक साझा करें", exact: true })).toBeVisible();
});

test("375px mobile tracking page has no horizontal overflow", async ({ page }) => {
  await seedDemoOrder(page, demoOrder(ACTIVE_CODE, "packed"));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/orders/?code=" + ACTIVE_CODE);
  await expect(page.getByTestId("tracking-timeline")).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});
