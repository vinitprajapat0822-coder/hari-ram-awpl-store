import { expect, test } from "@playwright/test";
import {
  normalizeSellerQueuePage,
  MAX_SELLER_QUEUE_PAGE_SIZE,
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

function makeQueueItem(overrides: Record<string, unknown> = {}) {
  return {
    opaqueReference: "cust-ref-9f2a8b7c6d5e4f3a",
    submittedAt: "2026-12-19T04:00:00.000Z",
    status: "RECEIVED",
    itemCount: 2,
    subtotalPaise: 249900,
    currency: "INR",
    version: 3,
    ...overrides,
  };
}

test("seller queue response rebuilds a minimal DTO and drops unexpected PII fields", () => {
  const payload = normalizeSellerQueuePage({
    items: [
      makeQueueItem({
        id: "internal-db-id",
        customer: {
          name: "Sensitive Synthetic Name",
          phone: "+910000000000",
          address: "Synthetic Private Address",
        },
        sellerEmail: "private@example.invalid",
        accessToken: "must-not-propagate",
      }),
    ],
    nextCursor: "opaque-next-page-token",
    debug: { serverTrace: "must-not-propagate" },
  });

  expect(payload).toEqual({
    items: [{
      opaqueReference: "cust-ref-9f2a8b7c6d5e4f3a",
      submittedAt: "2026-12-19T04:00:00.000Z",
      status: "RECEIVED",
      itemCount: 2,
      subtotalPaise: 249900,
      currency: "INR",
      version: 3,
    }],
    nextCursor: "opaque-next-page-token",
  });
  const serialized = JSON.stringify(payload);
  expect(serialized).not.toContain("Sensitive Synthetic Name");
  expect(serialized).not.toContain("+910000000000");
  expect(serialized).not.toContain("Synthetic Private Address");
  expect(serialized).not.toContain("private@example.invalid");
  expect(serialized).not.toContain("accessToken");
  expect(serialized).not.toContain("internal-db-id");
});

test("seller queue response accepts an empty terminal page", () => {
  expect(normalizeSellerQueuePage({ items: [], nextCursor: null })).toEqual({
    items: [],
    nextCursor: null,
  });
});

test("seller queue response rejects invalid envelopes and cursors", () => {
  expect(() => normalizeSellerQueuePage(null)).toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueuePage({ items: [] })).toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueuePage({
    items: [],
    nextCursor: "x".repeat(257),
  })).toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueuePage({
    items: [],
    nextCursor: "invalid\ncursor",
  })).toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueuePage({
    items: Array.from({ length: MAX_SELLER_QUEUE_PAGE_SIZE + 1 }, () => makeQueueItem()),
    nextCursor: null,
  })).toThrow(SellerOrderContractError);
});

test("seller queue response rejects malformed rows and unsafe numeric values", () => {
  const invalidRows = [
    makeQueueItem({ opaqueReference: "too-short" }),
    makeQueueItem({ opaqueReference: "contains space in reference" }),
    makeQueueItem({ submittedAt: "2026-02-30T00:00:00Z" }),
    makeQueueItem({ status: "OWNER" }),
    makeQueueItem({ itemCount: 0 }),
    makeQueueItem({ itemCount: MAX_SELLER_QUEUE_PAGE_SIZE + 1 }),
    makeQueueItem({ itemCount: 1.5 }),
    makeQueueItem({ subtotalPaise: -1 }),
    makeQueueItem({ subtotalPaise: 1.25 }),
    makeQueueItem({ subtotalPaise: Number.MAX_SAFE_INTEGER + 1 }),
    makeQueueItem({ currency: "USD" }),
    makeQueueItem({ version: 0 }),
    makeQueueItem({ version: 1.5 }),
  ];

  for (const item of invalidRows) {
    expect(() => normalizeSellerQueuePage({
      items: [item],
      nextCursor: null,
    })).toThrow(SellerOrderContractError);
  }
});

test("seller queue response rejects duplicate opaque references", () => {
  expect(() => normalizeSellerQueuePage({
    items: [makeQueueItem(), makeQueueItem()],
    nextCursor: null,
  })).toThrow(SellerOrderContractError);
});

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

test("seller queue query rejects impossible calendar dates and accepts leap-day instants", () => {
  expect(normalizeSellerQueueQuery({
    createdAfter: "2024-02-29T23:59:59Z",
  }).createdAfter).toBe("2024-02-29T23:59:59Z");

  const invalidInstants = [
    "2026-02-29T00:00:00Z",
    "2026-02-30T00:00:00Z",
    "2026-04-31T12:00:00+05:30",
    "2026-13-01T00:00:00Z",
    "2026-12-19T24:00:00Z",
    "2026-12-19T23:60:00Z",
  ];

  for (const createdAfter of invalidInstants) {
    expect(() => normalizeSellerQueueQuery({ createdAfter }))
      .toThrow(SellerOrderContractError);
  }
});

test("seller queue query enforces cursor and page-size boundaries", () => {
  expect(() => normalizeSellerQueueQuery({ cursor: "x".repeat(257) }))
    .toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueueQuery({ cursor: "bad\nvalue" }))
    .toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueueQuery({ limit: 0 }))
    .toThrow(SellerOrderContractError);
  expect(() => normalizeSellerQueueQuery({ limit: 1.5 }))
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

test("seller transition reason accepts the exact limit and omits blank text", () => {
  const maxReason = "x".repeat(500);
  expect(normalizeSellerOrderTransitionCommand({
    requestId: "request-1",
    expectedVersion: 1,
    nextStatus: "UNDER_REVIEW",
    reason: maxReason,
  }).reason).toBe(maxReason);

  expect(normalizeSellerOrderTransitionCommand({
    requestId: "request-1",
    expectedVersion: 1,
    nextStatus: "UNDER_REVIEW",
    reason: "   ",
  })).not.toHaveProperty("reason");
});

test("seller transition reason rejects over-limit text and control characters", () => {
  for (const reason of [
    "x".repeat(501),
    "reason\nforged audit line",
    "reason\u0000suffix",
    "reason\u007fsuffix",
  ]) {
    expect(() => normalizeSellerOrderTransitionCommand({
      requestId: "request-1",
      expectedVersion: 1,
      nextStatus: "UNDER_REVIEW",
      reason,
    })).toThrow(SellerOrderContractError);
  }
});

test("seller transition guard permits only the existing seller-reviewed state graph", () => {
  expect(isSellerOrderTransitionAllowed("RECEIVED", "UNDER_REVIEW")).toBe(true);
  expect(isSellerOrderTransitionAllowed("UNDER_REVIEW", "ACCEPTED")).toBe(true);
  expect(isSellerOrderTransitionAllowed("UNDER_REVIEW", "REJECTED")).toBe(true);
  expect(isSellerOrderTransitionAllowed("SUBMITTED", "ACCEPTED")).toBe(false);
  expect(isSellerOrderTransitionAllowed("REJECTED", "RECEIVED")).toBe(false);
  expect(isSellerOrderTransitionAllowed("DELIVERED", "DISPATCHED")).toBe(false);
});
