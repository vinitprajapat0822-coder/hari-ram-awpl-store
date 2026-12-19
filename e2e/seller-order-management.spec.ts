import { expect, test } from "@playwright/test";
import {
  normalizeSellerOrderTransitionCommand,
  normalizeSellerQueueQuery,
  isSellerOrderTransitionAllowed,
  toSellerOrderQueueItem,
  SellerOrderContractError,
  type OrderRequestDetailRecord,
} from "../src/lib/seller-order-management";

function makeDetail(overrides: Partial<OrderRequestDetailRecord> = {}): OrderRequestDetailRecord {
  return {
    id: "internal-db-id-0001",
    opaqueReference: "cust-ref-9f2a8b7c6d5e4f3a",
    submittedAt: "2026-12-19T04:00:00.000Z",
    status: "RECEIVED",
    version: 2,
    subtotalPaise: 249900,
    currency: "INR",
    customer: {
      name: "Synthetic Customer",
      phone: "+910000000000",
      deliveryAddress: "Synthetic Test Address, Jaipur",
    },
    items: [
      {
        productId: "test-product-a",
        productName: "Synthetic Product A",
        packSize: "100 g",
        quantity: 2,
        unitMrpPaise: 124950,
        lineTotalPaise: 249900,
      },
    ],
    ...overrides,
  };
}

test("seller queue projection redacts contact details and internal database ID", () => {
  const detail = makeDetail();
  const queueItem = toSellerOrderQueueItem(detail);

  expect(queueItem).toEqual({
    opaqueReference: "cust-ref-9f2a8b7c6d5e4f3a",
    submittedAt: "2026-12-19T04:00:00.000Z",
    status: "RECEIVED",
    itemCount: 1,
    subtotalPaise: 249900,
    currency: "INR",
    version: 2,
  });
  expect(queueItem).not.toHaveProperty("customer");
  expect(queueItem).not.toHaveProperty("items");
  expect(queueItem).not.toHaveProperty("id");
  expect(JSON.stringify(queueItem)).not.toContain("Synthetic Customer");
  expect(JSON.stringify(queueItem)).not.toContain("+910000000000");
  expect(JSON.stringify(queueItem)).not.toContain("Synthetic Test Address");
  expect(JSON.stringify(queueItem)).not.toContain("internal-db-id-0001");
});

test("seller queue query whitelists fields, de-duplicates statuses and applies safe defaults", () => {
  const query = normalizeSellerQueueQuery({
    statuses: ["RECEIVED", "UNDER_REVIEW", "RECEIVED"],
    createdAfter: "2026-12-18T00:00:00.000Z",
    createdBefore: "2026-12-19T23:59:59+05:30",
    cursor: "opaque-cursor-token",
    unexpected: "must-not-propagate",
    ownerId: "attacker-controlled",
    limit: 25,
  });

  expect(query).toEqual({
    statuses: ["RECEIVED", "UNDER_REVIEW"],
    createdAfter: "2026-12-18T00:00:00.000Z",
    createdBefore: "2026-12-19T23:59:59+05:30",
    cursor: "opaque-cursor-token",
    limit: 25,
  });
  expect(query).not.toHaveProperty("ownerId");
  expect(query).not.toHaveProperty("unexpected");

  expect(normalizeSellerQueueQuery({})).toEqual({
    statuses: [],
    limit: 20,
  });
});

test("seller queue query rejects unknown status, unzoned timestamps and oversized pages", () => {
  expect(() => normalizeSellerQueueQuery({ statuses: ["OWNER"] }))
    .toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueueQuery({ createdAfter: "2026-12-19T04:00:00" }))
    .toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueueQuery({ limit: 51 }))
    .toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueueQuery({
    createdAfter: "2026-12-20T00:00:00Z",
    createdBefore: "2026-12-19T00:00:00Z",
  })).toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueueQuery({ cursor: " " }))
    .toThrow(SellerOrderContractError);
});

test("seller transition command strips client actor/owner fields", () => {
  const command = normalizeSellerOrderTransitionCommand({
    requestId: "request-internal-0001",
    expectedVersion: 4,
    nextStatus: "UNDER_REVIEW",
    reason: "  Checking requested products  ",
    actor: "seller",
    role: "admin",
    ownerId: "attacker-controlled",
    approvedBy: "customer",
    status: "ACCEPTED",
  });

  expect(command).toEqual({
    requestId: "request-internal-0001",
    expectedVersion: 4,
    nextStatus: "UNDER_REVIEW",
    reason: "Checking requested products",
  });
  expect(command).not.toHaveProperty("actor");
  expect(command).not.toHaveProperty("role");
  expect(command).not.toHaveProperty("ownerId");
  expect(command).not.toHaveProperty("approvedBy");
  expect(command).not.toHaveProperty("status");
});

test("seller transition command rejects malformed identifiers, versions and reasons", () => {
  expect(() => normalizeSellerOrderTransitionCommand(null))
    .toThrow(SellerOrderContractError);
  expect(() => normalizeSellerOrderTransitionCommand({
    requestId: "",
    expectedVersion: 1,
    nextStatus: "RECEIVED",
  })).toThrow(SellerOrderContractError);
  expect(() => normalizeSellerOrderTransitionCommand({
    requestId: "request-1",
    expectedVersion: 0,
    nextStatus: "RECEIVED",
  })).toThrow(SellerOrderContractError);
  expect(() => normalizeSellerOrderTransitionCommand({
    requestId: "request-1",
    expectedVersion: 1,
    nextStatus: "ROOT",
  })).toThrow(SellerOrderContractError);
  expect(() => normalizeSellerOrderTransitionCommand({
    requestId: "request-1",
    expectedVersion: 1,
    nextStatus: "REJECTED",
    reason: "x".repeat(501),
  })).toThrow(SellerOrderContractError);
});

test("seller transition guard permits only the existing seller-reviewed state graph", () => {
  expect(isSellerOrderTransitionAllowed("RECEIVED", "UNDER_REVIEW")).toBe(true);
  expect(isSellerOrderTransitionAllowed("UNDER_REVIEW", "ACCEPTED")).toBe(true);
  expect(isSellerOrderTransitionAllowed("UNDER_REVIEW", "REJECTED")).toBe(true);
  expect(isSellerOrderTransitionAllowed("SUBMITTED", "ACCEPTED")).toBe(false);
  expect(isSellerOrderTransitionAllowed("REJECTED", "RECEIVED")).toBe(false);
  expect(isSellerOrderTransitionAllowed("DELIVERED", "DISPATCHED")).toBe(false);
});
