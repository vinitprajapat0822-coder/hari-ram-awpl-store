import { expect, test } from "@playwright/test";
import { seedCustomerSession } from "./helpers/auth";
import { DeliveryRouter } from "../src/lib/delivery/adapters/deliveryRouter";

const APP = "/hari-ram-awpl-store";
const ORDER_CODE = "AWPL-DEMO61";
const CREATED_AT = "2026-12-22T10:00:00.000Z";

const bookingRequest = {
  orderId: "11111111-1111-4111-8111-111111111111",
  orderCode: ORDER_CODE,
  pickup: { address: "Demo Store, Jaipur", latitude: 26.9124, longitude: 75.7873 },
  dropoff: { address: "Demo Customer, Jaipur", latitude: 26.9190, longitude: 75.8000 },
  distanceKm: 4.2,
  weightKg: 1.5,
};

function demoOrder() {
  return {
    id: "phase6-demo-order",
    order_code: ORDER_CODE,
    customer_id: null,
    customer_name: "Phase Six Demo Customer",
    customer_phone: "9876543210",
    delivery_address: "DEMO ADDRESS, Jaipur",
    store_id: null,
    store_name: "Demo Store Jaipur",
    mrp_total: 500,
    status: "out_for_delivery",
    language: "en",
    notes: "DEMO ONLY — no real order.",
    created_at: CREATED_AT,
    updated_at: CREATED_AT,
    pickup_latitude: 26.9124,
    pickup_longitude: 75.7873,
    dropoff_latitude: 26.9190,
    dropoff_longitude: 75.8000,
    coordinates_verified: false,
    coordinates_are_demo: true,
    order_items: [{
      id: "phase6-item",
      product_id: "demo-product",
      product_name: "Demo Herbal Product",
      pack_size: "100 ml",
      qty: 1,
      unit_mrp: 500,
    }],
    order_status_history: [
      { id: "phase6-pending", status: "pending", note: "Demo", changed_by: null, created_at: CREATED_AT },
      { id: "phase6-out", status: "out_for_delivery", note: "Demo dispatch", changed_by: null, created_at: "2026-12-22T10:15:00.000Z" },
    ],
    mode: "demo",
  };
}

async function seedTracking(page: import("@playwright/test").Page) {
  await seedCustomerSession(page);
  await page.addInitScript((order) => {
    window.localStorage.setItem("hari-ram-orders-v1", JSON.stringify([order]));
    window.localStorage.setItem("lang", "en");
  }, demoOrder());
}

test("delivery router falls back to manual for missing credentials, rules and booking failures", async () => {
  const router = new DeliveryRouter();

  const missingCredentials = await router.bookDelivery(bookingRequest, null);
  expect(missingCredentials.providerId).toBe("manual");
  expect(missingCredentials.fallback_to_manual).toBe(true);
  expect(missingCredentials.reason).toBe("credentials_missing");

  const testConfig = {
    partner: "porter_enterprise" as const,
    apiBaseUrl: "https://partner.example",
    apiKey: "test-only-placeholder",
    maxDistanceKm: 2,
    maxWeightKg: 5,
  };
  const outOfRange = await router.bookDelivery(bookingRequest, testConfig, async () => ({
    bookingId: "should-not-be-called",
  }));
  expect(outOfRange.providerId).toBe("manual");
  expect(outOfRange.fallback_to_manual).toBe(true);
  expect(outOfRange.reason).toBe("service_rules_not_matched");

  const requestFailure = await router.bookDelivery(
    bookingRequest,
    { ...testConfig, maxDistanceKm: 20 },
    async () => { throw new Error("simulated provider failure"); },
  );
  expect(requestFailure.providerId).toBe("manual");
  expect(requestFailure.fallback_to_manual).toBe(true);
  expect(requestFailure.reason).toBe("booking_failed");
});

test("orders map preview labels are localized and demo coordinates are clearly marked", async ({ page }) => {
  await seedTracking(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/orders/?code=" + ORDER_CODE);

  const preview = page.getByTestId("delivery-map-preview");
  await expect(preview).toBeVisible();
  await expect(preview).toContainText("Delivery route preview");
  await expect(preview).toContainText("Demo / Preview");
  await expect(preview).toContainText("From store");
  await expect(preview.locator("iframe")).toHaveCount(0);

  await page.locator(".language-switcher button").nth(1).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(preview).toContainText("डिलीवरी मार्ग का पूर्वावलोकन");
  await expect(preview).toContainText("डेमो / पूर्वावलोकन");
  await expect(preview).toContainText("स्टोर से");
});

test("375px order tracking map preview has no horizontal overflow", async ({ page }) => {
  await seedTracking(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(APP + "/orders/?code=" + ORDER_CODE);
  await expect(page.getByTestId("delivery-map-preview")).toBeVisible();

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body).toBeLessThanOrEqual(dimensions.viewport);
});
