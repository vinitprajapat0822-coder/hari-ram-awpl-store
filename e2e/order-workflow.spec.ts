import { expect, test } from "@playwright/test";
import {
  canTransitionOrderStatus,
  getAllowedOrderTransitions,
  MAX_ORDER_REQUEST_LINES,
  MAX_ORDER_REQUEST_QUANTITY,
  normalizeOrderRequestPayload,
  OrderActor,
  OrderRequestValidationError,
} from "@/lib/order-workflow";

function captureValidationError(action: () => unknown): OrderRequestValidationError {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(OrderRequestValidationError);
    return error as OrderRequestValidationError;
  }
  throw new Error("Expected an order request validation error.");
}

test("normalizes valid order lines and keeps only trusted input fields", () => {
  const payload = normalizeOrderRequestPayload({
    customer_name: "Should not be copied",
    delivery_address: "Should not be copied",
    total: 1,
    items: [
      { product_id: "awpl-jeeveda-rice-bran-oil-2l", quantity: 2, mrp: 1, subtotal: 2 },
      { product_id: "awpl-sniss-herbal-hairdoc", quantity: 1, selling_price: 0 },
    ],
  });

  expect(payload).toEqual({
    items: [
      { product_id: "awpl-jeeveda-rice-bran-oil-2l", quantity: 2 },
      { product_id: "awpl-sniss-herbal-hairdoc", quantity: 1 },
    ],
  });
  expect(Object.keys(payload)).toEqual(["items"]);
  expect(Object.keys(payload.items[0])).toEqual(["product_id", "quantity"]);
  expect(JSON.stringify(payload)).not.toContain("Should not be copied");
  expect(JSON.stringify(payload)).not.toContain("selling_price");
  expect(JSON.stringify(payload)).not.toContain("subtotal");
});

test("accepts the maximum supported order-line count", () => {
  const items = Array.from({ length: MAX_ORDER_REQUEST_LINES }, (_, index) => ({
    product_id: "awpl-product-" + index,
    quantity: 1,
  }));

  expect(normalizeOrderRequestPayload({ items }).items).toHaveLength(MAX_ORDER_REQUEST_LINES);
});

test("rejects an empty order request", () => {
  expect(captureValidationError(() => normalizeOrderRequestPayload({ items: [] })).code).toBe("INVALID_ITEMS");
});

test("rejects a missing items array and a non-object body", () => {
  expect(captureValidationError(() => normalizeOrderRequestPayload({})).code).toBe("INVALID_ITEMS");
  expect(captureValidationError(() => normalizeOrderRequestPayload(null)).code).toBe("INVALID_REQUEST");
});

test("rejects more than the maximum order-line count", () => {
  const items = Array.from({ length: MAX_ORDER_REQUEST_LINES + 1 }, (_, index) => ({
    product_id: "awpl-product-" + index,
    quantity: 1,
  }));

  expect(captureValidationError(() => normalizeOrderRequestPayload({ items })).code).toBe("TOO_MANY_ITEMS");
});

test("rejects missing, malformed and non-canonical product IDs", () => {
  for (const product_id of ["", " ", "../private", "AWPL-Product", "product/name"]) {
    expect(captureValidationError(() => normalizeOrderRequestPayload({
      items: [{ product_id, quantity: 1 }],
    })).code).toBe("INVALID_PRODUCT_ID");
  }
});

test("rejects duplicate product IDs rather than silently combining cart lines", () => {
  expect(captureValidationError(() => normalizeOrderRequestPayload({
    items: [
      { product_id: "awpl-product-one", quantity: 1 },
      { product_id: "awpl-product-one", quantity: 2 },
    ],
  })).code).toBe("DUPLICATE_PRODUCT_ID");
});

test("accepts quantities from 1 through the configured maximum", () => {
  const payload = normalizeOrderRequestPayload({
    items: [
      { product_id: "awpl-small-quantity", quantity: 1 },
      { product_id: "awpl-maximum-quantity", quantity: MAX_ORDER_REQUEST_QUANTITY },
    ],
  });

  expect(payload.items.map((item) => item.quantity)).toEqual([1, MAX_ORDER_REQUEST_QUANTITY]);
});

test("rejects zero, negative, fractional, unsafe and excessive quantities", () => {
  const invalidQuantities = [
    0,
    -1,
    1.5,
    MAX_ORDER_REQUEST_QUANTITY + 1,
    Number.MAX_SAFE_INTEGER + 1,
    "2",
    null,
  ];

  for (const quantity of invalidQuantities) {
    expect(captureValidationError(() => normalizeOrderRequestPayload({
      items: [{ product_id: "awpl-product-one", quantity }],
    })).code).toBe("INVALID_QUANTITY");
  }
});

test("validation errors expose stable codes and field paths", () => {
  try {
    normalizeOrderRequestPayload({
      items: [{ product_id: "awpl-product-one", quantity: 0 }],
    });
    throw new Error("Expected validation to fail");
  } catch (error) {
    expect(error).toBeInstanceOf(OrderRequestValidationError);
    expect((error as OrderRequestValidationError).code).toBe("INVALID_QUANTITY");
    expect((error as OrderRequestValidationError).field).toBe("items[0].quantity");
  }
});

test("system can acknowledge submission but cannot accept or dispatch", () => {
  expect(canTransitionOrderStatus("SUBMITTED", "RECEIVED", "system")).toBe(true);
  expect(canTransitionOrderStatus("SUBMITTED", "ACCEPTED", "system")).toBe(false);
  expect(canTransitionOrderStatus("ACCEPTED", "DISPATCHED", "system")).toBe(false);
});

test("seller must follow the review lifecycle without skipping states", () => {
  expect(canTransitionOrderStatus("SUBMITTED", "RECEIVED", "seller")).toBe(false);
  expect(canTransitionOrderStatus("RECEIVED", "UNDER_REVIEW", "seller")).toBe(true);
  expect(canTransitionOrderStatus("RECEIVED", "ACCEPTED", "seller")).toBe(false);
  expect(canTransitionOrderStatus("UNDER_REVIEW", "ACCEPTED", "seller")).toBe(true);
  expect(canTransitionOrderStatus("UNDER_REVIEW", "REJECTED", "seller")).toBe(true);
  expect(canTransitionOrderStatus("ACCEPTED", "DISPATCHED", "seller")).toBe(true);
  expect(canTransitionOrderStatus("DISPATCHED", "DELIVERED", "seller")).toBe(true);
});

test("terminal states cannot be reopened or changed without an approved transition", () => {
  expect(getAllowedOrderTransitions("REJECTED")).toEqual([]);
  expect(getAllowedOrderTransitions("DELIVERED")).toEqual([]);
  expect(canTransitionOrderStatus("DELIVERED", "ACCEPTED", "seller")).toBe(false);
  expect(canTransitionOrderStatus("REJECTED", "RECEIVED", "system")).toBe(false);
});

test("a customer actor is not authorized to perform seller or system transitions", () => {
  const customer: OrderActor = "customer";
  expect(canTransitionOrderStatus("SUBMITTED", "RECEIVED", customer)).toBe(false);
  expect(canTransitionOrderStatus("UNDER_REVIEW", "ACCEPTED", customer)).toBe(false);
});
