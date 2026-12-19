export const MAX_ORDER_REQUEST_LINES = 50;
export const MAX_ORDER_REQUEST_QUANTITY = 99;

export type OrderRequestItem = {
  product_id: string;
  quantity: number;
};

export type OrderRequestPayload = {
  items: OrderRequestItem[];
};

export type OrderRequestValidationCode =
  | "INVALID_REQUEST"
  | "INVALID_ITEMS"
  | "TOO_MANY_ITEMS"
  | "INVALID_PRODUCT_ID"
  | "DUPLICATE_PRODUCT_ID"
  | "INVALID_QUANTITY";

export class OrderRequestValidationError extends Error {
  readonly code: OrderRequestValidationCode;
  readonly field: string;

  constructor(code: OrderRequestValidationCode, message: string, field: string) {
    super(message);
    this.name = "OrderRequestValidationError";
    this.code = code;
    this.field = field;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Whitelist the only fields a browser may submit for an order request.
 *
 * Prices, subtotals, customer identity, order status and seller decisions are
 * deliberately excluded. The trusted backend must load product facts and
 * calculate every amount again before recording a request.
 */
export function normalizeOrderRequestPayload(input: unknown): OrderRequestPayload {
  if (!isRecord(input)) {
    throw new OrderRequestValidationError(
      "INVALID_REQUEST",
      "Order request must be a JSON object.",
      "body"
    );
  }

  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new OrderRequestValidationError(
      "INVALID_ITEMS",
      "Add at least one product to the order request.",
      "items"
    );
  }

  if (input.items.length > MAX_ORDER_REQUEST_LINES) {
    throw new OrderRequestValidationError(
      "TOO_MANY_ITEMS",
      `An order request can contain at most ${MAX_ORDER_REQUEST_LINES} product lines.`,
      "items"
    );
  }

  const seenProductIds = new Set<string>();
  const items = input.items.map((rawItem, index): OrderRequestItem => {
    if (!isRecord(rawItem)) {
      throw new OrderRequestValidationError(
        "INVALID_ITEMS",
        "Each order line must be an object.",
        `items[${index}]`
      );
    }

    const productId = typeof rawItem.product_id === "string"
      ? rawItem.product_id.trim()
      : "";

    if (!/^[a-z0-9][a-z0-9-]{0,99}$/.test(productId)) {
      throw new OrderRequestValidationError(
        "INVALID_PRODUCT_ID",
        "Each product line must contain a valid catalogue product ID.",
        `items[${index}].product_id`
      );
    }

    if (seenProductIds.has(productId)) {
      throw new OrderRequestValidationError(
        "DUPLICATE_PRODUCT_ID",
        "A product may appear only once in the order request. Combine its quantity into one line.",
        `items[${index}].product_id`
      );
    }

    if (
      typeof rawItem.quantity !== "number" ||
      !Number.isSafeInteger(rawItem.quantity) ||
      rawItem.quantity < 1 ||
      rawItem.quantity > MAX_ORDER_REQUEST_QUANTITY
    ) {
      throw new OrderRequestValidationError(
        "INVALID_QUANTITY",
        `Quantity must be a whole number from 1 to ${MAX_ORDER_REQUEST_QUANTITY}.`,
        `items[${index}].quantity`
      );
    }

    seenProductIds.add(productId);
    return { product_id: productId, quantity: rawItem.quantity };
  });

  return { items };
}

export type OrderStatus =
  | "SUBMITTED"
  | "RECEIVED"
  | "UNDER_REVIEW"
  | "ACCEPTED"
  | "REJECTED"
  | "DISPATCHED"
  | "DELIVERED";

export type OrderActor = "system" | "seller" | "customer";
type TransitionActor = Exclude<OrderActor, "customer">;

type TransitionRules = Partial<Record<OrderStatus, readonly TransitionActor[]>>;

/**
 * Seller-reviewed lifecycle. Payment, cancellation and refund states are
 * intentionally omitted until the real seller policy and fulfilment process
 * have been confirmed and separately approved.
 */
const allowedTransitions: Record<OrderStatus, TransitionRules> = {
  SUBMITTED: {
    RECEIVED: ["system"],
  },
  RECEIVED: {
    UNDER_REVIEW: ["seller"],
  },
  UNDER_REVIEW: {
    ACCEPTED: ["seller"],
    REJECTED: ["seller"],
  },
  ACCEPTED: {
    DISPATCHED: ["seller"],
  },
  REJECTED: {},
  DISPATCHED: {
    DELIVERED: ["seller"],
  },
  DELIVERED: {},
};

/** Pure policy check; a server must still authenticate the actor independently. */
export function canTransitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus,
  actor: OrderActor
): boolean {
  if (actor === "customer") return false;
  return allowedTransitions[current][next]?.includes(actor) ?? false;
}

export function getAllowedOrderTransitions(
  current: OrderStatus
): readonly OrderStatus[] {
  return Object.keys(allowedTransitions[current]) as OrderStatus[];
}
