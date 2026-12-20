import { expect, test } from "@playwright/test";
import {
  evaluateStoreEligibility,
  findNearestEligibleStores,
  type StoreRoutingRecord,
  type StoreRoutingPolicy,
} from "../src/lib/store-routing";

const policy: StoreRoutingPolicy = {
  maxStockAgeMs: 10 * 60 * 1000,
  maxDeliveryDistanceKm: 25,
};

const customer = { latitude: 26.9124, longitude: 75.7873 };
const now = new Date("2026-12-18T05:00:00.000Z"); // 10:30 AM Asia/Kolkata

function makeStore(overrides: Partial<StoreRoutingRecord> = {}): StoreRoutingRecord {
  return {
    id: "store-jaipur-01",
    name: "Test store",
    address: "Synthetic test address",
    latitude: 26.9200,
    longitude: 75.7900,
    timeZone: "Asia/Kolkata",
    isActive: true,
    capacityStatus: "ACCEPTING_ORDERS",
    openingHours: {
      sun: null,
      mon: { opensAt: "09:00", closesAt: "18:00" },
      tue: { opensAt: "09:00", closesAt: "18:00" },
      wed: { opensAt: "09:00", closesAt: "18:00" },
      thu: { opensAt: "09:00", closesAt: "18:00" },
      fri: { opensAt: "09:00", closesAt: "18:00" },
      sat: { opensAt: "09:00", closesAt: "18:00" },
    },
    stockVerifiedAt: "2026-12-18T04:55:00.000Z",
    availableStockByProductId: { "test-product-a": 4, "test-product-b": 2 },
    ...overrides,
  };
}

test("eligibility requires all requested products, fresh stock, open hours and spare capacity", () => {
  const store = makeStore();
  const result = evaluateStoreEligibility(
    store,
    customer,
    [
      { productId: "test-product-a", quantity: 2 },
      { productId: "test-product-b", quantity: 2 },
    ],
    now,
    policy
  );

  expect(result.eligible).toBe(true);
});

test("a nearer store without the complete requested cart is excluded", () => {
  const nearestButOutOfStock = makeStore({
    id: "near-but-out-of-stock",
    availableStockByProductId: { "test-product-a": 9 },
  });
  const fartherAndEligible = makeStore({
    id: "farther-eligible",
    latitude: 26.95,
    longitude: 75.81,
  });

  const result = findNearestEligibleStores(
    [fartherAndEligible, nearestButOutOfStock],
    customer,
    [{ productId: "test-product-a", quantity: 1 }, { productId: "test-product-b", quantity: 1 }],
    now,
    policy
  );

  expect(result.map((store) => store.id)).toEqual(["farther-eligible"]);
});

test("closed, stale-stock, paused and over-capacity stores are excluded", () => {
  const closed = makeStore({
    openingHours: {
      sun: null, mon: null, tue: null, wed: null, thu: null, fri: null, sat: null,
    },
  });
  const stale = makeStore({ stockVerifiedAt: "2026-12-18T04:00:00.000Z" });
  const paused = makeStore({ capacityStatus: "PAUSED" });
  const full = makeStore({ capacityStatus: "AT_CAPACITY" });

  for (const store of [closed, stale, paused, full]) {
    const result = evaluateStoreEligibility(
      store,
      customer,
      [{ productId: "test-product-a", quantity: 1 }],
      now,
      policy
    );
    expect(result.eligible).toBe(false);
  }
});

test("routing rejects invalid coordinates, bad policies and empty carts", () => {
  const store = makeStore();

  expect(evaluateStoreEligibility(store, { latitude: 200, longitude: 0 }, [{ productId: "a", quantity: 1 }], now, policy))
    .toMatchObject({ eligible: false, reason: "INVALID_CUSTOMER_LOCATION" });
  expect(evaluateStoreEligibility(store, customer, [], now, policy))
    .toMatchObject({ eligible: false, reason: "EMPTY_REQUEST" });
  expect(evaluateStoreEligibility(store, customer, [{ productId: "a", quantity: 1 }], now, { ...policy, maxStockAgeMs: 0 }))
    .toMatchObject({ eligible: false, reason: "INVALID_POLICY" });
});

test("duplicate cart lines are aggregated before checking stock", () => {
  const store = makeStore({
    availableStockByProductId: { "test-product-a": 3 },
  });

  const overRequested = evaluateStoreEligibility(
    store,
    customer,
    [
      { productId: "test-product-a", quantity: 2 },
      { productId: "test-product-a", quantity: 2 },
    ],
    now,
    policy
  );
  expect(overRequested).toMatchObject({
    eligible: false,
    reason: "INSUFFICIENT_STOCK",
  });

  const exactlyAvailable = evaluateStoreEligibility(
    makeStore({ availableStockByProductId: { "test-product-a": 4 } }),
    customer,
    [
      { productId: "test-product-a", quantity: 2 },
      { productId: "test-product-a", quantity: 2 },
    ],
    now,
    policy
  );
  expect(exactlyAvailable.eligible).toBe(true);
});

test("invalid time zone, malformed opening hours and invalid evaluation time are distinguished", () => {
  const request = [{ productId: "test-product-a", quantity: 1 }];

  expect(evaluateStoreEligibility(
    makeStore({ timeZone: "Not/A_Real_Zone" }),
    customer,
    request,
    now,
    policy
  )).toMatchObject({ eligible: false, reason: "INVALID_TIME_ZONE" });

  expect(evaluateStoreEligibility(
    makeStore({
      openingHours: {
        sun: null,
        mon: { opensAt: "18:00", closesAt: "09:00" },
        tue: { opensAt: "09:00", closesAt: "18:00" },
        wed: { opensAt: "09:00", closesAt: "18:00" },
        thu: { opensAt: "09:00", closesAt: "18:00" },
        fri: { opensAt: "18:00", closesAt: "09:00" },
        sat: { opensAt: "09:00", closesAt: "18:00" },
      },
    }),
    customer,
    request,
    now,
    policy
  )).toMatchObject({ eligible: false, reason: "INVALID_OPENING_HOURS" });

  expect(evaluateStoreEligibility(
    makeStore(),
    customer,
    request,
    new Date("invalid"),
    policy
  )).toMatchObject({ eligible: false, reason: "INVALID_CURRENT_TIME" });
});

test("eligible stores are sorted by distance and then stable store ID", () => {
  const sameDistanceB = makeStore({
    id: "store-b",
    latitude: 26.9200,
    longitude: 75.7900,
  });
  const sameDistanceA = makeStore({
    id: "store-a",
    latitude: 26.9200,
    longitude: 75.7900,
  });
  const farther = makeStore({
    id: "store-farther",
    latitude: 26.95,
    longitude: 75.81,
  });

  const result = findNearestEligibleStores(
    [farther, sameDistanceB, sameDistanceA],
    customer,
    [{ productId: "test-product-a", quantity: 1 }],
    now,
    policy
  );

  expect(result.map((store) => store.id)).toEqual([
    "store-a",
    "store-b",
    "store-farther",
  ]);
});

test("stock snapshots require an explicit timezone and cannot be future-dated", () => {
  const request = [{ productId: "test-product-a", quantity: 1 }];

  for (const stockVerifiedAt of [
    "2026-12-18T04:55:00",
    "2026-12-18T05:30:00.000Z",
  ]) {
    const result = evaluateStoreEligibility(
      makeStore({ stockVerifiedAt }),
      customer,
      request,
      now,
      policy
    );
    expect(result).toMatchObject({
      eligible: false,
      reason: "STOCK_TIMESTAMP_INVALID",
    });
  }
});

test("missing runtime opening-hours or inventory objects fail closed", () => {
  const request = [{ productId: "test-product-a", quantity: 1 }];

  const missingHours = evaluateStoreEligibility(
    makeStore({ openingHours: undefined as unknown as StoreRoutingRecord["openingHours"] }),
    customer,
    request,
    now,
    policy
  );
  expect(missingHours).toMatchObject({
    eligible: false,
    reason: "CLOSED",
  });

  const missingInventory = evaluateStoreEligibility(
    makeStore({
      availableStockByProductId: undefined as unknown as Readonly<Record<string, number>>,
    }),
    customer,
    request,
    now,
    policy
  );
  expect(missingInventory).toMatchObject({
    eligible: false,
    reason: "INSUFFICIENT_STOCK",
  });
});

test("store finder route explains why live nearest-store results are unavailable", async ({ page }) => {
  await page.goto("stores/");
  await expect(page.getByRole("heading", { name: "Find an eligible store" })).toBeVisible();
  await expect(page.getByText("Verified branch data is not configured yet")).toBeVisible();
  await expect(page.getByRole("button", { name: "Use my location" })).toBeDisabled();
});

test("store finder content switches to Hindi", async ({ page }) => {
  await page.goto("stores/");
  await page.getByRole("button", { name: /Switch language to Hindi/ }).click();
  await expect(page.getByRole("heading", { name: "स्टोर खोजें" })).toBeVisible();
});
