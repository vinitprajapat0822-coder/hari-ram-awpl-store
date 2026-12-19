import {
  canTransitionOrderStatus,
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
  | "INVALID_REASON";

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
