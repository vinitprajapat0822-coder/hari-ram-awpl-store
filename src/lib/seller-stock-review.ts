import {
  MAX_ORDER_REQUEST_LINES,
  MAX_ORDER_REQUEST_QUANTITY,
  type OrderStatus,
} from "@/lib/order-workflow";

export type StockAvailability = "UNCHECKED" | "AVAILABLE" | "UNAVAILABLE";

export type SellerStockReviewLine = {
  productId: string;
  requestedQuantity: number;
  availability: StockAvailability;
};

export type SellerStockReviewInput = {
  currentStatus: OrderStatus;
  items: SellerStockReviewLine[];
  packLabelAndMrpVerified: boolean;
};

export type SellerStockReviewDecision = "BLOCKED" | "ACCEPT" | "REJECT";

export type SellerStockReviewReason =
  | "ORDER_NOT_UNDER_REVIEW"
  | "STOCK_CHECK_INCOMPLETE"
  | "STOCK_UNAVAILABLE"
  | "PACK_LABEL_MRP_UNCONFIRMED"
  | "ALL_ITEMS_AVAILABLE";

export type SellerStockReviewEvaluation = {
  decision: SellerStockReviewDecision;
  nextStatus: "ACCEPTED" | "REJECTED" | null;
  reason: SellerStockReviewReason;
  totalLines: number;
  checkedLines: number;
  unavailableLines: number;
  packLabelAndMrpVerified: boolean;
};

export type SellerStockReviewErrorCode =
  | "INVALID_INPUT"
  | "INVALID_STATUS"
  | "INVALID_ITEMS"
  | "TOO_MANY_ITEMS"
  | "INVALID_PRODUCT_ID"
  | "DUPLICATE_PRODUCT_ID"
  | "INVALID_QUANTITY"
  | "INVALID_AVAILABILITY"
  | "INVALID_PRICE_CONFIRMATION";

export class SellerStockReviewError extends Error {
  readonly code: SellerStockReviewErrorCode;
  readonly field: string;

  constructor(code: SellerStockReviewErrorCode, message: string, field: string) {
    super(message);
    this.name = "SellerStockReviewError";
    this.code = code;
    this.field = field;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const ORDER_STATUSES: readonly OrderStatus[] = [
  "SUBMITTED",
  "RECEIVED",
  "UNDER_REVIEW",
  "ACCEPTED",
  "REJECTED",
  "DISPATCHED",
  "DELIVERED",
];

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" &&
    ORDER_STATUSES.includes(value as OrderStatus);
}

/**
 * Evaluates a seller's item-by-item stock review before the existing
 * UNDER_REVIEW -> ACCEPTED/REJECTED transition.
 *
 * This is a pure domain policy helper. It does not prove seller identity,
 * read inventory, reserve stock, verify pack labels, calculate prices, or
 * persist a decision. A trusted backend must independently verify every
 * input and enforce the same policy atomically before a real transition.
 *
 * Unknown input fields (including actor, seller ID, price and order status
 * override fields) are never copied into the result.
 */
export function evaluateSellerStockReview(
  input: unknown
): SellerStockReviewEvaluation {
  if (!isRecord(input)) {
    throw new SellerStockReviewError(
      "INVALID_INPUT",
      "Stock review input must be an object.",
      "body"
    );
  }

  if (!isOrderStatus(input.currentStatus)) {
    throw new SellerStockReviewError(
      "INVALID_STATUS",
      "Current order status must be a known order state.",
      "currentStatus"
    );
  }

  if (
    !Array.isArray(input.items) ||
    input.items.length === 0
  ) {
    throw new SellerStockReviewError(
      "INVALID_ITEMS",
      "Stock review must contain at least one order line.",
      "items"
    );
  }

  if (input.items.length > MAX_ORDER_REQUEST_LINES) {
    throw new SellerStockReviewError(
      "TOO_MANY_ITEMS",
      `Stock review cannot contain more than ${MAX_ORDER_REQUEST_LINES} lines.`,
      "items"
    );
  }

  if (typeof input.packLabelAndMrpVerified !== "boolean") {
    throw new SellerStockReviewError(
      "INVALID_PRICE_CONFIRMATION",
      "Pack-label and current MRP verification must be explicitly recorded.",
      "packLabelAndMrpVerified"
    );
  }

  const seenProductIds = new Set<string>();
  const items = input.items.map((rawItem, index): SellerStockReviewLine => {
    const field = `items[${index}]`;
    if (!isRecord(rawItem)) {
      throw new SellerStockReviewError(
        "INVALID_ITEMS",
        "Each stock-review line must be an object.",
        field
      );
    }

    const productId = typeof rawItem.productId === "string"
      ? rawItem.productId.trim()
      : "";

    if (!/^[a-z0-9][a-z0-9-]{0,99}$/.test(productId)) {
      throw new SellerStockReviewError(
        "INVALID_PRODUCT_ID",
        "Each line must contain a canonical catalogue product ID.",
        `${field}.productId`
      );
    }

    if (seenProductIds.has(productId)) {
      throw new SellerStockReviewError(
        "DUPLICATE_PRODUCT_ID",
        "A stock-review page cannot contain duplicate product IDs.",
        `${field}.productId`
      );
    }

    if (
      typeof rawItem.requestedQuantity !== "number" ||
      !Number.isSafeInteger(rawItem.requestedQuantity) ||
      rawItem.requestedQuantity < 1 ||
      rawItem.requestedQuantity > MAX_ORDER_REQUEST_QUANTITY
    ) {
      throw new SellerStockReviewError(
        "INVALID_QUANTITY",
        `Requested quantity must be a whole number from 1 to ${MAX_ORDER_REQUEST_QUANTITY}.`,
        `${field}.requestedQuantity`
      );
    }

    if (
      rawItem.availability !== "UNCHECKED" &&
      rawItem.availability !== "AVAILABLE" &&
      rawItem.availability !== "UNAVAILABLE"
    ) {
      throw new SellerStockReviewError(
        "INVALID_AVAILABILITY",
        "Availability must be UNCHECKED, AVAILABLE or UNAVAILABLE.",
        `${field}.availability`
      );
    }

    seenProductIds.add(productId);
    return {
      productId,
      requestedQuantity: rawItem.requestedQuantity,
      availability: rawItem.availability,
    };
  });

  const totalLines = items.length;
  const checkedLines = items.filter(
    (item) => item.availability !== "UNCHECKED"
  ).length;
  const unavailableLines = items.filter(
    (item) => item.availability === "UNAVAILABLE"
  ).length;

  const result = (
    decision: SellerStockReviewDecision,
    nextStatus: SellerStockReviewEvaluation["nextStatus"],
    reason: SellerStockReviewReason
  ): SellerStockReviewEvaluation => ({
    decision,
    nextStatus,
    reason,
    totalLines,
    checkedLines,
    unavailableLines,
    packLabelAndMrpVerified: input.packLabelAndMrpVerified as boolean,
  });

  if (input.currentStatus !== "UNDER_REVIEW") {
    return result("BLOCKED", null, "ORDER_NOT_UNDER_REVIEW");
  }

  if (checkedLines !== totalLines) {
    return result("BLOCKED", null, "STOCK_CHECK_INCOMPLETE");
  }

  // Partial acceptance is deliberately not supported. If even one requested
  // line is unavailable, the entire request must be rejected for follow-up.
  if (unavailableLines > 0) {
    return result("REJECT", "REJECTED", "STOCK_UNAVAILABLE");
  }

  if (!input.packLabelAndMrpVerified) {
    return result("BLOCKED", null, "PACK_LABEL_MRP_UNCONFIRMED");
  }

  return result("ACCEPT", "ACCEPTED", "ALL_ITEMS_AVAILABLE");
}
