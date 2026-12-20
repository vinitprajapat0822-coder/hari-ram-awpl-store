import { expect, test } from "@playwright/test";
import {
  evaluateInventorySnapshot,
  InventorySnapshotValidationError,
  type InventorySnapshotInput,
} from "@/lib/inventory-snapshot";

const NOW = Date.parse("2026-12-20T10:00:00.000Z");

function makeSnapshot(overrides: Partial<InventorySnapshotInput> = {}) {
  return {
    storeId: "demo-store-jaipur",
    productId: "demo-product-a",
    snapshotVersion: 12,
    observedAt: "2026-12-20T09:55:00.000Z",
    onHandQuantity: 20,
    reservedQuantity: 3,
    committedQuantity: 4,
    quarantinedQuantity: 1,
    requestedQuantity: 5,
    nowEpochMs: NOW,
    maxSnapshotAgeMs: 10 * 60 * 1000,
    ...overrides,
  };
}

test("computes available-to-promise from on-hand less all unavailable allocations", () => {
  const result = evaluateInventorySnapshot(makeSnapshot({
    onHandQuantity: 20,
    reservedQuantity: 3,
    committedQuantity: 4,
    quarantinedQuantity: 1,
    requestedQuantity: 12,
  }));

  expect(result).toEqual({
    decision: "AVAILABLE",
    reason: "SUFFICIENT_AVAILABLE_QUANTITY",
    availableToPromiseQuantity: 12,
    requestedQuantity: 12,
    snapshotVersion: 12,
    snapshotAgeMs: 5 * 60 * 1000,
  });
});

test("returns insufficient when available-to-promise is below requested quantity", () => {
  const result = evaluateInventorySnapshot(makeSnapshot({
    requestedQuantity: 13,
  }));

  expect(result.decision).toBe("INSUFFICIENT");
  expect(result.reason).toBe("INSUFFICIENT_AVAILABLE_QUANTITY");
  expect(result.availableToPromiseQuantity).toBe(12);
});

test("permits the exact available quantity boundary", () => {
  const result = evaluateInventorySnapshot(makeSnapshot({
    requestedQuantity: 12,
  }));

  expect(result.decision).toBe("AVAILABLE");
  expect(result.availableToPromiseQuantity).toBe(result.requestedQuantity);
});

test("fails closed when the snapshot exceeds the supplied freshness policy", () => {
  const result = evaluateInventorySnapshot(makeSnapshot({
    observedAt: "2026-12-20T09:40:00.000Z",
    maxSnapshotAgeMs: 10 * 60 * 1000,
  }));

  expect(result.decision).toBe("STALE");
  expect(result.reason).toBe("SNAPSHOT_TOO_OLD");
  expect(result.availableToPromiseQuantity).toBe(12);
});

test("does not apply a hard-coded freshness limit", () => {
  const result = evaluateInventorySnapshot(makeSnapshot({
    observedAt: "2026-12-20T09:40:00.000Z",
    maxSnapshotAgeMs: 20 * 60 * 1000,
  }));

  expect(result.decision).toBe("AVAILABLE");
});

test("quarantined, reserved and committed stock are never available to promise", () => {
  const result = evaluateInventorySnapshot(makeSnapshot({
    onHandQuantity: 10,
    reservedQuantity: 2,
    committedQuantity: 2,
    quarantinedQuantity: 3,
    requestedQuantity: 4,
  }));

  expect(result.availableToPromiseQuantity).toBe(3);
  expect(result.decision).toBe("INSUFFICIENT");
});

test("rejects invalid stock balances rather than allowing negative availability", () => {
  expect(() => evaluateInventorySnapshot(makeSnapshot({
    onHandQuantity: 5,
    reservedQuantity: 4,
    committedQuantity: 2,
  }))).toThrow(InventorySnapshotValidationError);

  expect(() => evaluateInventorySnapshot(makeSnapshot({
    onHandQuantity: 5,
    reservedQuantity: Number.MAX_SAFE_INTEGER,
  }))).toThrow(InventorySnapshotValidationError);
});

test("rejects malformed references, snapshot versions and timestamps", () => {
  expect(() => evaluateInventorySnapshot(makeSnapshot({ storeId: "../store" }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ productId: "bad/product" }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ snapshotVersion: 0 }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ observedAt: "2026-12-20T09:55:00" }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ observedAt: "not-a-date" }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ observedAt: "2026-02-30T09:55:00.000Z" }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ observedAt: "2026-12-20T09:55:00+15:00" }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ observedAt: "2023-02-29T09:55:00.000Z" }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ observedAt: "2024-02-29T09:55:00.000Z" }))).not.toThrow();
});

test("rejects a future observation timestamp", () => {
  expect(() => evaluateInventorySnapshot(makeSnapshot({
    observedAt: "2026-12-20T10:01:00.000Z",
  }))).toThrow(InventorySnapshotValidationError);
});

test("rejects negative, fractional and unsafe stock quantities", () => {
  for (const value of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    expect(() => evaluateInventorySnapshot(makeSnapshot({
      onHandQuantity: value,
    }))).toThrow(InventorySnapshotValidationError);
  }
});

test("rejects invalid requested quantities, clocks and freshness policy", () => {
  expect(() => evaluateInventorySnapshot(makeSnapshot({ requestedQuantity: 0 }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ requestedQuantity: 1.5 }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ requestedQuantity: 100 }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ nowEpochMs: 0 }))).toThrow(InventorySnapshotValidationError);
  expect(() => evaluateInventorySnapshot(makeSnapshot({ maxSnapshotAgeMs: -1 }))).toThrow(InventorySnapshotValidationError);
});

test("unknown client-supplied prices, seller IDs and approval flags never enter the result", () => {
  const result = evaluateInventorySnapshot({
    ...makeSnapshot(),
    sellerId: "browser-controlled-seller",
    pricePaise: 1,
    approved: true,
    orderStatus: "ACCEPTED",
  });

  expect(JSON.stringify(result)).not.toContain("sellerId");
  expect(JSON.stringify(result)).not.toContain("pricePaise");
  expect(JSON.stringify(result)).not.toContain("approved");
  expect(JSON.stringify(result)).not.toContain("orderStatus");
});

test("accepts unknown fields without copying them into its output", () => {
  const result = evaluateInventorySnapshot({
    ...makeSnapshot(),
    notes: "do not persist",
    customerPhone: "do not persist",
  });

  expect(result.decision).toBe("AVAILABLE");
  expect(Object.keys(result).sort()).toEqual([
    "availableToPromiseQuantity",
    "decision",
    "reason",
    "requestedQuantity",
    "snapshotAgeMs",
    "snapshotVersion",
  ]);
});
