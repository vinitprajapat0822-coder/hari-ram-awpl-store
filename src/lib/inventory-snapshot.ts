import { MAX_ORDER_REQUEST_QUANTITY } from "@/lib/order-workflow";

export type InventorySnapshotDecision =
  | "AVAILABLE"
  | "INSUFFICIENT"
  | "STALE";

export type InventorySnapshotReason =
  | "SUFFICIENT_AVAILABLE_QUANTITY"
  | "INSUFFICIENT_AVAILABLE_QUANTITY"
  | "SNAPSHOT_TOO_OLD";

export type InventorySnapshotInput = {
  storeId: string;
  productId: string;
  snapshotVersion: number;
  observedAt: string;
  onHandQuantity: number;
  reservedQuantity: number;
  committedQuantity: number;
  quarantinedQuantity: number;
  requestedQuantity: number;
  nowEpochMs: number;
  maxSnapshotAgeMs: number;
};

export type InventorySnapshotEvaluation = {
  decision: InventorySnapshotDecision;
  reason: InventorySnapshotReason;
  availableToPromiseQuantity: number;
  requestedQuantity: number;
  snapshotVersion: number;
  snapshotAgeMs: number;
};

export type InventorySnapshotErrorCode =
  | "INVALID_INPUT"
  | "INVALID_STORE_ID"
  | "INVALID_PRODUCT_ID"
  | "INVALID_SNAPSHOT_VERSION"
  | "INVALID_OBSERVED_AT"
  | "FUTURE_OBSERVATION"
  | "INVALID_STOCK_QUANTITY"
  | "INVALID_REQUESTED_QUANTITY"
  | "INVALID_CLOCK"
  | "INVALID_FRESHNESS_POLICY"
  | "INVALID_STOCK_BALANCE";

export class InventorySnapshotValidationError extends Error {
  readonly code: InventorySnapshotErrorCode;
  readonly field: string;

  constructor(code: InventorySnapshotErrorCode, message: string, field: string) {
    super(message);
    this.name = "InventorySnapshotValidationError";
    this.code = code;
    this.field = field;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCanonicalReference(value: unknown): value is string {
  return typeof value === "string" &&
    /^[a-z0-9][a-z0-9-]{0,99}$/.test(value);
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0;
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0;
}

function parseZonedInstant(value: unknown): number | null {
  if (typeof value !== "string") {
    return null;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const offsetHour = match[9] ? Number(match[9]) : 0;
  const offsetMinute = match[10] ? Number(match[10]) : 0;

  if (
    month < 1 || month > 12 ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    offsetHour > 14 ||
    offsetMinute > 59 ||
    (offsetHour === 14 && offsetMinute !== 0)
  ) {
    return null;
  }

  // setUTCFullYear avoids Date.UTC's special 1900 offset for years 0–99.
  const calendarDate = new Date(0);
  calendarDate.setUTCFullYear(year, month, 0);
  const daysInMonth = calendarDate.getUTCDate();
  if (day < 1 || day > daysInMonth) {
    return null;
  }

  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

/**
 * Evaluates one trusted store/product stock snapshot before order acceptance.
 *
 * Available-to-promise quantity is:
 * onHand - reserved - committed - quarantined.
 *
 * This helper is a pure policy evaluator only. It does not authenticate a
 * seller, fetch inventory, establish snapshot freshness, reserve stock, write
 * an order, or provide concurrency protection. A trusted backend must obtain
 * the snapshot and policy clock itself, then atomically re-check and reserve
 * all requested lines while transitioning the order.
 *
 * Unknown input fields are never copied into the result.
 */
export function evaluateInventorySnapshot(
  input: unknown
): InventorySnapshotEvaluation {
  if (!isRecord(input)) {
    throw new InventorySnapshotValidationError(
      "INVALID_INPUT",
      "Inventory snapshot input must be an object.",
      "body"
    );
  }

  if (!isCanonicalReference(input.storeId)) {
    throw new InventorySnapshotValidationError(
      "INVALID_STORE_ID",
      "A canonical store reference is required.",
      "storeId"
    );
  }

  if (!isCanonicalReference(input.productId)) {
    throw new InventorySnapshotValidationError(
      "INVALID_PRODUCT_ID",
      "A canonical catalogue product reference is required.",
      "productId"
    );
  }

  if (!isPositiveSafeInteger(input.snapshotVersion)) {
    throw new InventorySnapshotValidationError(
      "INVALID_SNAPSHOT_VERSION",
      "Snapshot version must be a positive safe integer.",
      "snapshotVersion"
    );
  }

  const observedAt = parseZonedInstant(input.observedAt);
  if (observedAt === null) {
    throw new InventorySnapshotValidationError(
      "INVALID_OBSERVED_AT",
      "Observation time must be a valid ISO timestamp with a timezone.",
      "observedAt"
    );
  }

  if (
    !isNonNegativeSafeInteger(input.onHandQuantity) ||
    !isNonNegativeSafeInteger(input.reservedQuantity) ||
    !isNonNegativeSafeInteger(input.committedQuantity) ||
    !isNonNegativeSafeInteger(input.quarantinedQuantity)
  ) {
    throw new InventorySnapshotValidationError(
      "INVALID_STOCK_QUANTITY",
      "Stock quantities must be non-negative safe integers.",
      "stockQuantities"
    );
  }

  if (
    !isPositiveSafeInteger(input.requestedQuantity) ||
    input.requestedQuantity > MAX_ORDER_REQUEST_QUANTITY
  ) {
    throw new InventorySnapshotValidationError(
      "INVALID_REQUESTED_QUANTITY",
      `Requested quantity must be a whole number from 1 to ${MAX_ORDER_REQUEST_QUANTITY}.`,
      "requestedQuantity"
    );
  }

  if (!isPositiveSafeInteger(input.nowEpochMs)) {
    throw new InventorySnapshotValidationError(
      "INVALID_CLOCK",
      "The trusted evaluation clock must be a positive safe integer.",
      "nowEpochMs"
    );
  }

  if (!isNonNegativeSafeInteger(input.maxSnapshotAgeMs)) {
    throw new InventorySnapshotValidationError(
      "INVALID_FRESHNESS_POLICY",
      "Maximum permitted snapshot age must be a non-negative safe integer.",
      "maxSnapshotAgeMs"
    );
  }

  if (observedAt > input.nowEpochMs) {
    throw new InventorySnapshotValidationError(
      "FUTURE_OBSERVATION",
      "Inventory observation time cannot be in the future.",
      "observedAt"
    );
  }

  const allocatedQuantity =
    input.reservedQuantity +
    input.committedQuantity +
    input.quarantinedQuantity;

  if (
    !Number.isSafeInteger(allocatedQuantity) ||
    allocatedQuantity > input.onHandQuantity
  ) {
    throw new InventorySnapshotValidationError(
      "INVALID_STOCK_BALANCE",
      "Reserved, committed and quarantined quantities cannot exceed on-hand stock.",
      "stockQuantities"
    );
  }

  const availableToPromiseQuantity =
    input.onHandQuantity - allocatedQuantity;
  const snapshotAgeMs = input.nowEpochMs - observedAt;

  const result = (
    decision: InventorySnapshotDecision,
    reason: InventorySnapshotReason
  ): InventorySnapshotEvaluation => ({
    decision,
    reason,
    availableToPromiseQuantity,
    requestedQuantity: input.requestedQuantity as number,
    snapshotVersion: input.snapshotVersion as number,
    snapshotAgeMs,
  });

  // Freshness policy is supplied by the trusted backend after G1/G2 approval.
  // Stale data fails closed; the helper never guesses a permissible age.
  if (snapshotAgeMs > input.maxSnapshotAgeMs) {
    return result("STALE", "SNAPSHOT_TOO_OLD");
  }

  if (availableToPromiseQuantity < input.requestedQuantity) {
    return result("INSUFFICIENT", "INSUFFICIENT_AVAILABLE_QUANTITY");
  }

  return result("AVAILABLE", "SUFFICIENT_AVAILABLE_QUANTITY");
}
