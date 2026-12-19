import {
  canTransitionOrderStatus,
  MAX_ORDER_REQUEST_LINES,
  MAX_ORDER_REQUEST_QUANTITY,
  type OrderStatus,
} from "@/lib/order-workflow";

export const MAX_SELLER_QUEUE_PAGE_SIZE = 50;
export const DEFAULT_SELLER_QUEUE_PAGE_SIZE = 20;
export const MAX_SELLER_ACTION_REASON_LENGTH = 500;

const ORDER_STATUSES: readonly OrderStatus[] = [
  "SUBMITTED",
  "RECEIVED",
  "UNDER_REVIEW",
  "ACCEPTED",
  "REJECTED",
  "DISPATCHED",
  "DELIVERED",
];

export type OrderRequestLineSnapshot = {
  productId: string;
  productName: string;
  packSize: string;
  quantity: number;
  /** Integer paise, calculated from the trusted catalogue on the backend. */
  unitMrpPaise: number;
  /** Integer paise, calculated by the backend; never accepted from the browser. */
  lineTotalPaise: number;
};

export type OrderRequestDetailRecord = {
  /** Private database identifier; never expose it as the customer tracking secret. */
  id: string;
  /** Server-generated, high-entropy reference intended for controlled customer lookup. */
  opaqueReference: string;
  submittedAt: string;
  status: OrderStatus;
  version: number;
  subtotalPaise: number;
  currency: "INR";
  customer: {
    name: string;
    phone: string;
    deliveryAddress: string;
  };
  items: readonly OrderRequestLineSnapshot[];
};

/**
 * Seller queue read model. Contact details and delivery address are deliberately
 * omitted; a seller must open an individually authorized detail view to see PII.
 */
export type SellerOrderQueueItem = {
  opaqueReference: string;
  submittedAt: string;
  status: OrderStatus;
  itemCount: number;
  subtotalPaise: number;
  currency: "INR";
  version: number;
};

export type SellerQueuePage = {
  items: SellerOrderQueueItem[];
  nextCursor: string | null;
};

export type SellerQueueQuery = {
  statuses: OrderStatus[];
  createdAfter?: string;
  createdBefore?: string;
  limit: number;
  cursor?: string;
};

export type SellerOrderTransitionCommand = {
  /** Internal request identifier used only by the authenticated seller API. */
  requestId: string;
  /** Optimistic concurrency guard; backend must compare and update atomically. */
  expectedVersion: number;
  nextStatus: OrderStatus;
  reason?: string;
};

export type SellerOrderManagementPort = {
  /**
   * Implement only in a trusted server environment. Each call must authenticate
   * and authorize the seller independently; this TypeScript interface is not auth.
   */
  listQueue(query: SellerQueueQuery): Promise<SellerQueuePage>;
  getDetail(requestId: string): Promise<OrderRequestDetailRecord | null>;
  applyTransition(command: SellerOrderTransitionCommand): Promise<OrderRequestDetailRecord>;
};

export type SellerOrderContractErrorCode =
  | "INVALID_QUERY"
  | "INVALID_STATUS_FILTER"
  | "INVALID_DATE"
  | "INVALID_DATE_RANGE"
  | "INVALID_PAGE_SIZE"
  | "INVALID_CURSOR"
  | "INVALID_COMMAND"
  | "INVALID_REQUEST_ID"
  | "INVALID_VERSION"
  | "INVALID_NEXT_STATUS"
  | "INVALID_REASON"
  | "INVALID_RESPONSE"
  | "INVALID_QUEUE_ITEMS"
  | "INVALID_QUEUE_ITEM"
  | "INVALID_OPAQUE_REFERENCE"
  | "INVALID_SUBMITTED_AT"
  | "INVALID_ITEM_COUNT"
  | "INVALID_SUBTOTAL"
  | "INVALID_CURRENCY"
  | "DUPLICATE_OPAQUE_REFERENCE"
  | "INVALID_NEXT_CURSOR"
  | "INVALID_DETAIL_RECORD"
  | "INVALID_PRIVATE_ID"
  | "INVALID_CUSTOMER"
  | "INVALID_CUSTOMER_NAME"
  | "INVALID_CUSTOMER_PHONE"
  | "INVALID_CUSTOMER_ADDRESS"
  | "INVALID_DETAIL_ITEMS"
  | "INVALID_DETAIL_ITEM"
  | "INVALID_PACK_SIZE"
  | "INVALID_UNIT_PRICE"
  | "INVALID_LINE_TOTAL"
  | "INVALID_SUBTOTAL_MISMATCH"
  | "INVALID_PRODUCT_ID"
  | "INVALID_QUANTITY"
  | "INVALID_CUSTOMER_STATUS_RESPONSE"
  | "INVALID_STATUS_HISTORY"
  | "INVALID_STATUS_EVENT"
  | "INVALID_STATUS_SEQUENCE"
  | "INVALID_STATUS_TIMESTAMP";

export class SellerOrderContractError extends Error {
  readonly code: SellerOrderContractErrorCode;
  readonly field: string;

  constructor(code: SellerOrderContractErrorCode, message: string, field: string) {
    super(message);
    this.name = "SellerOrderContractError";
    this.code = code;
    this.field = field;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" &&
    ORDER_STATUSES.includes(value as OrderStatus);
}

function isExplicitIsoInstant(value: unknown): value is string {
  if (typeof value !== "string") return false;

  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  // Date.parse normalizes impossible dates (for example, February 30) instead
  // of rejecting them, so validate the calendar components before parsing.
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ][month - 1];

  if (
    month < 1 ||
    month > 12 ||
    daysInMonth === undefined ||
    day < 1 ||
    day > daysInMonth ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    return false;
  }

  if (
    match[9] !== undefined &&
    (Number(match[9]) > 23 || Number(match[10]) > 59)
  ) {
    return false;
  }

  return Number.isFinite(Date.parse(value));
}

/**
 * Validate an untrusted seller-queue API response and rebuild a minimal DTO.
 *
 * Extra response properties are intentionally discarded so accidental PII,
 * internal IDs or backend-only fields cannot flow into the seller queue UI.
 * This is client-side shape validation only; it does not authenticate a seller
 * or replace backend authorization/RLS.
 */
export function normalizeSellerQueuePage(input: unknown): SellerQueuePage {
  if (!isRecord(input)) {
    throw new SellerOrderContractError(
      "INVALID_RESPONSE",
      "Seller queue response must be an object.",
      "response"
    );
  }

  if (!Array.isArray(input.items) || input.items.length > MAX_SELLER_QUEUE_PAGE_SIZE) {
    throw new SellerOrderContractError(
      "INVALID_QUEUE_ITEMS",
      `Seller queue response must contain an array of at most ${MAX_SELLER_QUEUE_PAGE_SIZE} items.`,
      "items"
    );
  }

  if (!Object.prototype.hasOwnProperty.call(input, "nextCursor")) {
    throw new SellerOrderContractError(
      "INVALID_NEXT_CURSOR",
      "Seller queue response must include nextCursor as a token or null.",
      "nextCursor"
    );
  }

  const nextCursor = input.nextCursor;
  if (
    nextCursor !== null &&
    (
      typeof nextCursor !== "string" ||
      nextCursor.trim().length === 0 ||
      nextCursor.length > 256 ||
      /[\u0000-\u001f\u007f]/.test(nextCursor)
    )
  ) {
    throw new SellerOrderContractError(
      "INVALID_NEXT_CURSOR",
      "nextCursor must be null or a non-empty opaque token of at most 256 characters.",
      "nextCursor"
    );
  }

  const seenReferences = new Set<string>();
  const items = input.items.map((rawItem, index): SellerOrderQueueItem => {
    const field = `items[${index}]`;
    if (!isRecord(rawItem)) {
      throw new SellerOrderContractError(
        "INVALID_QUEUE_ITEM",
        "Each seller queue item must be an object.",
        field
      );
    }

    const opaqueReference = rawItem.opaqueReference;
    if (
      typeof opaqueReference !== "string" ||
      !/^[A-Za-z0-9_-]{16,256}$/.test(opaqueReference)
    ) {
      throw new SellerOrderContractError(
        "INVALID_OPAQUE_REFERENCE",
        "Queue reference must be a bounded URL-safe opaque token.",
        `${field}.opaqueReference`
      );
    }

    if (seenReferences.has(opaqueReference)) {
      throw new SellerOrderContractError(
        "DUPLICATE_OPAQUE_REFERENCE",
        "A seller queue page cannot contain duplicate references.",
        `${field}.opaqueReference`
      );
    }

    if (!isExplicitIsoInstant(rawItem.submittedAt)) {
      throw new SellerOrderContractError(
        "INVALID_SUBMITTED_AT",
        "submittedAt must be a valid ISO timestamp with an explicit timezone.",
        `${field}.submittedAt`
      );
    }

    if (!isOrderStatus(rawItem.status)) {
      throw new SellerOrderContractError(
        "INVALID_STATUS_FILTER",
        "Queue item status must be a known order state.",
        `${field}.status`
      );
    }

    if (
      typeof rawItem.itemCount !== "number" ||
      !Number.isSafeInteger(rawItem.itemCount) ||
      rawItem.itemCount < 1 ||
      rawItem.itemCount > MAX_ORDER_REQUEST_LINES
    ) {
      throw new SellerOrderContractError(
        "INVALID_ITEM_COUNT",
        `itemCount must be a whole number from 1 to ${MAX_ORDER_REQUEST_LINES}.`,
        `${field}.itemCount`
      );
    }

    if (
      typeof rawItem.subtotalPaise !== "number" ||
      !Number.isSafeInteger(rawItem.subtotalPaise) ||
      rawItem.subtotalPaise < 0
    ) {
      throw new SellerOrderContractError(
        "INVALID_SUBTOTAL",
        "subtotalPaise must be a non-negative safe integer.",
        `${field}.subtotalPaise`
      );
    }

    if (rawItem.currency !== "INR") {
      throw new SellerOrderContractError(
        "INVALID_CURRENCY",
        "Queue item currency must be INR.",
        `${field}.currency`
      );
    }

    if (
      typeof rawItem.version !== "number" ||
      !Number.isSafeInteger(rawItem.version) ||
      rawItem.version < 1
    ) {
      throw new SellerOrderContractError(
        "INVALID_VERSION",
        "Queue item version must be a positive safe integer.",
        `${field}.version`
      );
    }

    seenReferences.add(opaqueReference);
    return {
      opaqueReference,
      submittedAt: rawItem.submittedAt,
      status: rawItem.status,
      itemCount: rawItem.itemCount,
      subtotalPaise: rawItem.subtotalPaise,
      currency: "INR",
      version: rawItem.version,
    };
  });

  return {
    items,
    nextCursor,
  };
}

/**
 * Validate a seller detail response returned by a trusted, already-authorized
 * backend, then rebuild it from an explicit allow-list.
 *
 * Customer fields are intentionally present only in this detail DTO. This
 * parser does not authorize the caller; the API must verify seller membership
 * and request scope before sending this response.
 */
export function normalizeSellerOrderDetailRecord(input: unknown): OrderRequestDetailRecord {
  if (!isRecord(input)) {
    throw new SellerOrderContractError(
      "INVALID_DETAIL_RECORD",
      "Seller order detail must be an object.",
      "response"
    );
  }

  const normalizeText = (
    value: unknown,
    maximumLength: number,
    code: SellerOrderContractErrorCode,
    field: string
  ): string => {
    if (
      typeof value !== "string" ||
      value.length > maximumLength ||
      /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value)
    ) {
      throw new SellerOrderContractError(
        code,
        `${field} must be text of at most ${maximumLength} characters without control characters.`,
        field
      );
    }
    const normalized = value.trim().replace(/\s+/g, " ");
    if (!normalized) {
      throw new SellerOrderContractError(
        code,
        `${field} is required.`,
        field
      );
    }
    return normalized;
  };

  const id = normalizeText(input.id, 128, "INVALID_PRIVATE_ID", "id");
  const opaqueReference = input.opaqueReference;
  if (
    typeof opaqueReference !== "string" ||
    !/^[A-Za-z0-9_-]{16,256}$/.test(opaqueReference)
  ) {
    throw new SellerOrderContractError(
      "INVALID_OPAQUE_REFERENCE",
      "Detail reference must be a bounded URL-safe opaque token.",
      "opaqueReference"
    );
  }

  if (!isExplicitIsoInstant(input.submittedAt)) {
    throw new SellerOrderContractError(
      "INVALID_SUBMITTED_AT",
      "submittedAt must be a valid ISO timestamp with an explicit timezone.",
      "submittedAt"
    );
  }

  if (!isOrderStatus(input.status)) {
    throw new SellerOrderContractError(
      "INVALID_STATUS_FILTER",
      "Detail status must be a known order state.",
      "status"
    );
  }

  if (
    typeof input.version !== "number" ||
    !Number.isSafeInteger(input.version) ||
    input.version < 1
  ) {
    throw new SellerOrderContractError(
      "INVALID_VERSION",
      "Detail version must be a positive safe integer.",
      "version"
    );
  }

  if (input.currency !== "INR") {
    throw new SellerOrderContractError(
      "INVALID_CURRENCY",
      "Detail currency must be INR.",
      "currency"
    );
  }

  if (!isRecord(input.customer)) {
    throw new SellerOrderContractError(
      "INVALID_CUSTOMER",
      "Customer detail must be an object.",
      "customer"
    );
  }

  const customerName = normalizeText(
    input.customer.name,
    120,
    "INVALID_CUSTOMER_NAME",
    "customer.name"
  );
  const customerPhone = normalizeText(
    input.customer.phone,
    32,
    "INVALID_CUSTOMER_PHONE",
    "customer.phone"
  );
  if (
    !/^[+0-9(). -]{5,32}$/.test(customerPhone) ||
    !/[0-9]/.test(customerPhone)
  ) {
    throw new SellerOrderContractError(
      "INVALID_CUSTOMER_PHONE",
      "customer.phone must contain 5–32 phone characters and at least one digit.",
      "customer.phone"
    );
  }
  const customerAddress = normalizeText(
    input.customer.deliveryAddress,
    500,
    "INVALID_CUSTOMER_ADDRESS",
    "customer.deliveryAddress"
  );
  const customer = {
    name: customerName,
    phone: customerPhone,
    deliveryAddress: customerAddress,
  };

  if (
    !Array.isArray(input.items) ||
    input.items.length === 0 ||
    input.items.length > MAX_ORDER_REQUEST_LINES
  ) {
    throw new SellerOrderContractError(
      "INVALID_DETAIL_ITEMS",
      `Detail must contain between 1 and ${MAX_ORDER_REQUEST_LINES} item lines.`,
      "items"
    );
  }

  let computedSubtotal = 0;
  const items = input.items.map((rawItem, index): OrderRequestLineSnapshot => {
    const field = `items[${index}]`;
    if (!isRecord(rawItem)) {
      throw new SellerOrderContractError(
        "INVALID_DETAIL_ITEM",
        "Each detail item must be an object.",
        field
      );
    }

    const productId = rawItem.productId;
    if (
      typeof productId !== "string" ||
      !/^[a-z0-9][a-z0-9-]{0,99}$/.test(productId)
    ) {
      throw new SellerOrderContractError(
        "INVALID_PRODUCT_ID",
        "Detail productId must be a valid catalogue identifier.",
        `${field}.productId`
      );
    }

    const productName = normalizeText(
      rawItem.productName,
      180,
      "INVALID_DETAIL_ITEM",
      `${field}.productName`
    );
    const packSize = normalizeText(
      rawItem.packSize,
      80,
      "INVALID_PACK_SIZE",
      `${field}.packSize`
    );

    if (
      typeof rawItem.quantity !== "number" ||
      !Number.isSafeInteger(rawItem.quantity) ||
      rawItem.quantity < 1 ||
      rawItem.quantity > MAX_ORDER_REQUEST_QUANTITY
    ) {
      throw new SellerOrderContractError(
        "INVALID_QUANTITY",
        `Quantity must be a whole number from 1 to ${MAX_ORDER_REQUEST_QUANTITY}.`,
        `${field}.quantity`
      );
    }

    if (
      typeof rawItem.unitMrpPaise !== "number" ||
      !Number.isSafeInteger(rawItem.unitMrpPaise) ||
      rawItem.unitMrpPaise < 0
    ) {
      throw new SellerOrderContractError(
        "INVALID_UNIT_PRICE",
        "unitMrpPaise must be a non-negative safe integer.",
        `${field}.unitMrpPaise`
      );
    }

    const expectedLineTotal = rawItem.unitMrpPaise * rawItem.quantity;
    if (
      !Number.isSafeInteger(expectedLineTotal) ||
      typeof rawItem.lineTotalPaise !== "number" ||
      !Number.isSafeInteger(rawItem.lineTotalPaise) ||
      rawItem.lineTotalPaise !== expectedLineTotal
    ) {
      throw new SellerOrderContractError(
        "INVALID_LINE_TOTAL",
        "lineTotalPaise must equal unitMrpPaise multiplied by quantity.",
        `${field}.lineTotalPaise`
      );
    }

    computedSubtotal += expectedLineTotal;
    if (!Number.isSafeInteger(computedSubtotal)) {
      throw new SellerOrderContractError(
        "INVALID_SUBTOTAL_MISMATCH",
        "The detail subtotal exceeds the safe integer range.",
        "subtotalPaise"
      );
    }

    return {
      productId,
      productName,
      packSize,
      quantity: rawItem.quantity,
      unitMrpPaise: rawItem.unitMrpPaise,
      lineTotalPaise: expectedLineTotal,
    };
  });

  if (
    typeof input.subtotalPaise !== "number" ||
    !Number.isSafeInteger(input.subtotalPaise) ||
    input.subtotalPaise < 0 ||
    input.subtotalPaise !== computedSubtotal
  ) {
    throw new SellerOrderContractError(
      "INVALID_SUBTOTAL_MISMATCH",
      "subtotalPaise must equal the sum of the validated line totals.",
      "subtotalPaise"
    );
  }

  return {
    id,
    opaqueReference,
    submittedAt: input.submittedAt,
    status: input.status,
    version: input.version,
    subtotalPaise: computedSubtotal,
    currency: "INR",
    customer,
    items,
  };
}

/** Whitelist query fields and reject broad/ambiguous page requests. */
export function normalizeSellerQueueQuery(input: unknown): SellerQueueQuery {
  if (!isRecord(input)) {
    throw new SellerOrderContractError("INVALID_QUERY", "Queue query must be an object.", "query");
  }

  const rawStatuses = input.statuses ?? [];
  if (!Array.isArray(rawStatuses) || !rawStatuses.every(isOrderStatus)) {
    throw new SellerOrderContractError(
      "INVALID_STATUS_FILTER",
      "Status filters must contain only known order states.",
      "statuses"
    );
  }

  const statuses = Array.from(new Set(rawStatuses as OrderStatus[]));
  const limit = input.limit === undefined ? DEFAULT_SELLER_QUEUE_PAGE_SIZE : input.limit;
  if (
    typeof limit !== "number" ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > MAX_SELLER_QUEUE_PAGE_SIZE
  ) {
    throw new SellerOrderContractError(
      "INVALID_PAGE_SIZE",
      `Page size must be from 1 to ${MAX_SELLER_QUEUE_PAGE_SIZE}.`,
      "limit"
    );
  }

  let createdAfter: string | undefined;
  if (input.createdAfter !== undefined) {
    if (!isExplicitIsoInstant(input.createdAfter)) {
      throw new SellerOrderContractError(
        "INVALID_DATE",
        "createdAfter must be an ISO timestamp with an explicit timezone.",
        "createdAfter"
      );
    }
    createdAfter = input.createdAfter;
  }

  let createdBefore: string | undefined;
  if (input.createdBefore !== undefined) {
    if (!isExplicitIsoInstant(input.createdBefore)) {
      throw new SellerOrderContractError(
        "INVALID_DATE",
        "createdBefore must be an ISO timestamp with an explicit timezone.",
        "createdBefore"
      );
    }
    createdBefore = input.createdBefore;
  }

  if (
    createdAfter !== undefined &&
    createdBefore !== undefined &&
    Date.parse(createdAfter) > Date.parse(createdBefore)
  ) {
    throw new SellerOrderContractError(
      "INVALID_DATE_RANGE",
      "createdAfter cannot be later than createdBefore.",
      "createdAfter"
    );
  }

  let cursor: string | undefined;
  if (input.cursor !== undefined) {
    if (
      typeof input.cursor !== "string" ||
      input.cursor.trim().length === 0 ||
      input.cursor.length > 256 ||
      /[\u0000-\u001f\u007f]/.test(input.cursor)
    ) {
      throw new SellerOrderContractError(
        "INVALID_CURSOR",
        "Cursor must be a non-empty opaque token of at most 256 characters.",
        "cursor"
      );
    }
    cursor = input.cursor;
  }

  return {
    statuses,
    ...(createdAfter ? { createdAfter } : {}),
    ...(createdBefore ? { createdBefore } : {}),
    limit,
    ...(cursor ? { cursor } : {}),
  };
}

/** Redact customer name, phone, address and internal database ID from queue rows. */
export function toSellerOrderQueueItem(
  record: OrderRequestDetailRecord
): SellerOrderQueueItem {
  return {
    opaqueReference: record.opaqueReference,
    submittedAt: record.submittedAt,
    status: record.status,
    itemCount: record.items.length,
    subtotalPaise: record.subtotalPaise,
    currency: record.currency,
    version: record.version,
  };
}

/** Strip all client-supplied actor/role/owner fields from a transition command. */
export function normalizeSellerOrderTransitionCommand(
  input: unknown
): SellerOrderTransitionCommand {
  if (!isRecord(input)) {
    throw new SellerOrderContractError(
      "INVALID_COMMAND",
      "Transition command must be an object.",
      "body"
    );
  }

  const requestId = typeof input.requestId === "string" ? input.requestId.trim() : "";
  if (!requestId || requestId.length > 128 || /[\u0000-\u001f\u007f]/.test(requestId)) {
    throw new SellerOrderContractError(
      "INVALID_REQUEST_ID",
      "Request ID must be a valid opaque/internal identifier.",
      "requestId"
    );
  }

  if (
    typeof input.expectedVersion !== "number" ||
    !Number.isSafeInteger(input.expectedVersion) ||
    input.expectedVersion < 1
  ) {
    throw new SellerOrderContractError(
      "INVALID_VERSION",
      "expectedVersion must be a positive safe integer.",
      "expectedVersion"
    );
  }

  if (!isOrderStatus(input.nextStatus)) {
    throw new SellerOrderContractError(
      "INVALID_NEXT_STATUS",
      "nextStatus must be a known order state.",
      "nextStatus"
    );
  }

  let reason: string | undefined;
  if (input.reason !== undefined) {
    if (
      typeof input.reason !== "string" ||
      input.reason.length > MAX_SELLER_ACTION_REASON_LENGTH ||
      /[\u0000-\u001f\u007f]/.test(input.reason)
    ) {
      throw new SellerOrderContractError(
        "INVALID_REASON",
        "reason must be text of at most " + MAX_SELLER_ACTION_REASON_LENGTH + " characters without control characters.",
        "reason"
      );
    }
    const trimmedReason = input.reason.trim();
    if (trimmedReason) reason = trimmedReason;
  }

  return {
    requestId,
    expectedVersion: input.expectedVersion,
    nextStatus: input.nextStatus,
    ...(reason ? { reason } : {}),
  };
}

/**
 * Domain guard only. The backend must authenticate the seller, derive the actor
 * from its trusted session, verify the current state/version, and append an
 * immutable status event in the same transaction as the state update.
 */
export function isSellerOrderTransitionAllowed(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus
): boolean {
  return canTransitionOrderStatus(currentStatus, nextStatus, "seller");
}


/** Public, data-minimised customer status history response. No customer PII. */
export type CustomerOrderStatusHistoryEvent = {
  status: OrderStatus;
  occurredAt: string;
};

export type CustomerOrderStatusResponse = {
  reference: string;
  status: OrderStatus;
  history: CustomerOrderStatusHistoryEvent[];
};

/**
 * Validate an untrusted customer status response and rebuild a public allow-list.
 * The endpoint must separately prove possession/ownership, rate-limit lookups,
 * and enforce backend access controls. This parser is not an authentication
 * mechanism and intentionally excludes customer details, items, seller data,
 * internal IDs, delivery location and carrier/ETA fields.
 */
export function normalizeCustomerOrderStatusResponse(
  input: unknown
): CustomerOrderStatusResponse {
  if (!isRecord(input)) {
    throw new SellerOrderContractError(
      "INVALID_CUSTOMER_STATUS_RESPONSE",
      "Customer status response must be an object.",
      "response"
    );
  }

  const reference = input.reference;
  if (
    typeof reference !== "string" ||
    !/^[A-Za-z0-9_-]{16,256}$/.test(reference)
  ) {
    throw new SellerOrderContractError(
      "INVALID_OPAQUE_REFERENCE",
      "Customer status reference must be a bounded high-entropy URL-safe token.",
      "reference"
    );
  }

  if (!isOrderStatus(input.status)) {
    throw new SellerOrderContractError(
      "INVALID_STATUS_FILTER",
      "Customer status must be a known order state.",
      "status"
    );
  }

  if (
    !Array.isArray(input.history) ||
    input.history.length < 1 ||
    input.history.length > ORDER_STATUSES.length
  ) {
    throw new SellerOrderContractError(
      "INVALID_STATUS_HISTORY",
      `Status history must contain between 1 and ${ORDER_STATUSES.length} events.`,
      "history"
    );
  }

  const history = input.history.map((rawEvent, index): CustomerOrderStatusHistoryEvent => {
    const field = `history[${index}]`;
    if (!isRecord(rawEvent) || !isOrderStatus(rawEvent.status)) {
      throw new SellerOrderContractError(
        "INVALID_STATUS_EVENT",
        "Each history event must contain a known status.",
        field
      );
    }

    if (!isExplicitIsoInstant(rawEvent.occurredAt)) {
      throw new SellerOrderContractError(
        "INVALID_STATUS_TIMESTAMP",
        "Each event timestamp must be a valid ISO instant with an explicit timezone.",
        `${field}.occurredAt`
      );
    }

    return {
      status: rawEvent.status,
      occurredAt: rawEvent.occurredAt,
    };
  });

  if (history[0].status !== "SUBMITTED") {
    throw new SellerOrderContractError(
      "INVALID_STATUS_SEQUENCE",
      "Status history must begin with SUBMITTED.",
      "history[0].status"
    );
  }

  for (let index = 1; index < history.length; index += 1) {
    const previous = history[index - 1];
    const current = history[index];
    const actor = previous.status === "SUBMITTED" ? "system" : "seller";
    if (
      Date.parse(current.occurredAt) <= Date.parse(previous.occurredAt) ||
      !canTransitionOrderStatus(previous.status, current.status, actor)
    ) {
      throw new SellerOrderContractError(
        "INVALID_STATUS_SEQUENCE",
        "History must follow the approved lifecycle in strictly increasing timestamp order.",
        `history[${index}]`
      );
    }
  }

  const latest = history[history.length - 1];
  if (latest.status !== input.status) {
    throw new SellerOrderContractError(
      "INVALID_STATUS_SEQUENCE",
      "The latest history event must match the current status.",
      "status"
    );
  }

  return {
    reference,
    status: input.status,
    history,
  };
}
