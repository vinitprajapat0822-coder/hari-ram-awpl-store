import { expect, test } from "@playwright/test";
import { seedCustomerSession, seedDealerSession } from "./helpers/auth";

const APP = "/hari-ram-awpl-store";
const ORDER_CODE = "AWPL-DEMO51";
const CREATED_AT = "2026-12-22T10:00:00.000Z";

function readyForPickupOrder() {
  return {
    id: "phase5-demo-order", order_code: ORDER_CODE, customer_id: null,
    customer_name: "Phase Five Demo Customer", customer_phone: "9876543210",
    delivery_address: "DEMO ADDRESS, Jaipur", store_id: null, store_name: "Demo Store Jaipur",
    mrp_total: 750, status: "ready_for_pickup", language: "en",
    notes: "DEMO ONLY — no real order.", delivery_provider: "manual",
    created_at: CREATED_AT, updated_at: CREATED_AT,
    order_items: [{ id: "phase5-item", product_id: "demo-product", product_name: "Demo Herbal Product", pack_size: "100 ml", qty: 1, unit_mrp: 750 }],
    order_status_history: [
      { id: "phase5-pending", status: "pending", note: "Demo", changed_by: null, created_at: CREATED_AT },
      { id: "phase5-confirmed", status: "confirmed", note: "Demo", changed_by: null, created_at: "2026-12-22T10:01:00.000Z" },
      { id: "phase5-packed", status: "packed", note: "Demo", changed_by: null, created_at: "2026-12-22T10:02:00.000Z" },
      { id: "phase5-ready", status: "ready_for_pickup", note: "Demo ready", changed_by: null, created_at: "2026-12-22T10:03:00.000Z" },
    ],
    mode: "demo",
  };
}

function orderWithRider(status: "out_for_delivery" | "delivered" = "out_for_delivery") {
  const order = readyForPickupOrder();
  const outAt = "2026-12-22T10:15:00.000Z";
  const doneAt = "2026-12-22T10:45:00.000Z";
  return {
    ...order, status, rider_name: "Demo Rider", rider_phone: "9876543210",
    vehicle_details: "Blue delivery scooter", delivery_provider: "manual",
    rider_assigned_at: "2026-12-22T10:10:00.000Z", out_for_delivery_at: outAt,
    delivered_at: status === "delivered" ? doneAt : null,
    delivery_otp: status === "delivered" ? "4321" : null,
    delivery_note: status === "delivered" ? "DEMO PHOTO REFERENCE: delivery at reception" : null,
    updated_at: status === "delivered" ? doneAt : outAt,
    order_status_history: [
      ...order.order_status_history,
      { id: "phase5-out", status: "out_for_delivery", note: "Demo dispatch", changed_by: null, created_at: outAt },
      ...(status === "delivered" ? [{ id: "phase5-delivered", status: "delivered", note: "Demo delivered", changed_by: null, created_at: doneAt }] : []),
    ],
  };
}

async function seedDashboard(page: import("@playwright/test").Page) {
  await seedDealerSession(page);
  await page.addInitScript((order) => {
    window.localStorage.setItem("hari-ram-store-dashboard-demo-v1", JSON.stringify([order]));
    window.localStorage.setItem("lang", "en");
  }, readyForPickupOrder());
}
async function seedTracking(page: import("@playwright/test").Page, order: ReturnType<typeof orderWithRider>) {
  await seedCustomerSession(page);
  await page.addInitScript((value) => {
    window.localStorage.setItem("hari-ram-orders-v1", JSON.stringify([value]));
    window.localStorage.setItem("lang", "en");
  }, order);
}

test("demo dashboard assigns a rider and completes the delivery lifecycle", async ({ page }) => {
  const orderPatches: Record<string, unknown>[] = [];
  await seedDashboard(page);
  page.on("request", (request) => {
    if (request.method() === "PATCH" && request.url().includes("/rest/v1/orders")) {
      try { orderPatches.push(request.postDataJSON() as Record<string, unknown>); } catch { /* Ignore empty PATCH bodies. */ }
    }
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/store-dashboard/");
  await expect(page.getByTestId("dealer-dashboard-mode-switch")).toBeVisible();
  const card = page.getByTestId("dashboard-order").filter({ hasText: ORDER_CODE });
  await expect(card.getByTestId("order-status")).toHaveText("Ready for pickup");

  await card.getByLabel("Rider name").fill("Demo Rider");
  await card.getByLabel("Rider phone").fill("9876543210");
  await card.getByLabel("Vehicle / Bike Number Plate").fill("Blue delivery scooter");
  await card.getByRole("button", { name: "Assign Rider", exact: true }).click();
  await expect(card).toContainText("Demo Rider");
  await expect(card.getByTestId("delivery-notifications-assigned")).toBeVisible();
  await expect(card.getByRole("link", { name: /Notify customer on WhatsApp · HI/ })).toHaveAttribute("href", /wa\.me\/919876543210/);

  await card.getByRole("button", { name: "Mark Out for Delivery", exact: true }).click();
  await expect(card.getByTestId("order-status")).toHaveText("Out for delivery");
  await expect(card.getByTestId("delivery-notifications-out")).toBeVisible();
  await card.getByLabel("Delivery OTP (optional)").fill("4321");
  await card.getByLabel("Delivery note / photo reference (optional)").fill("DEMO PHOTO REFERENCE: delivered at reception");
  await card.getByRole("button", { name: "Mark Delivered", exact: true }).click();
  await expect(card.getByTestId("order-status")).toHaveText("Delivered");
  await expect(card.getByTestId("delivery-notifications-delivered")).toBeVisible();

  expect(orderPatches.some((patch) =>
    patch.rider_name === "Demo Rider" && patch.rider_phone === "9876543210"
    && patch.vehicle_details === "Blue delivery scooter",
  )).toBe(true);
  expect(orderPatches.some((patch) =>
    patch.status === "delivered"
    && String(patch.delivery_note ?? "").includes("DEMO PHOTO REFERENCE")
    && patch.delivery_otp === "4321",
  )).toBe(true);
});

test("customer tracking displays rider info and delivery timestamps in EN and HI", async ({ page }) => {
  await seedTracking(page, orderWithRider("delivered"));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/orders/?code=" + ORDER_CODE);
  await expect(page.getByTestId("rider-info-card")).toBeVisible();
  await expect(page.getByTestId("rider-info-card")).toContainText("Demo Rider");
  await expect(page.getByTestId("rider-info-card").getByRole("link", { name: "9876543210" })).toHaveAttribute("href", "tel:9876543210");
  await expect(page.getByTestId("rider-info-card")).toContainText("Blue delivery scooter");
  await expect(page.getByTestId("rider-info-card")).toContainText("DEMO PHOTO REFERENCE");
  await expect(page.getByTestId("timeline-step-out_for_delivery")).toContainText("Out for delivery");
  await expect(page.getByTestId("timeline-step-delivered")).toContainText("Delivered");

  await page.locator(".language-switcher button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByTestId("rider-info-card")).toContainText("राइडर की जानकारी");
  await expect(page.getByTestId("rider-info-card")).toContainText("Demo Rider");
  await expect(page.getByTestId("rider-info-card")).toContainText("वाहन / बाइक नंबर प्लेट");
});

test("375px customer tracking has no horizontal overflow with rider details", async ({ page }) => {
  await seedTracking(page, orderWithRider("out_for_delivery"));
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/orders/?code=" + ORDER_CODE);
  await expect(page.getByTestId("rider-info-card")).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});
