export type StoreWeekday = "sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

export type StoreOpeningWindow = {
  opensAt: string;
  closesAt: string;
};

export type StoreOpeningHours = Record<StoreWeekday, StoreOpeningWindow | null>;

export type StoreCapacityStatus =
  | "ACCEPTING_ORDERS"
  | "AT_CAPACITY"
  | "PAUSED"
  | "UNKNOWN";

export type StoreRoutingRecord = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  isActive: boolean;
  capacityStatus: StoreCapacityStatus;
  openingHours: StoreOpeningHours;
  stockVerifiedAt: string | null;
  availableStockByProductId: Readonly<Record<string, number>>;
};

export type StoreRoutingItem = {
  productId: string;
  quantity: number;
};

export type StoreRoutingPolicy = {
  /** Maximum age of the store's complete stock snapshot, in milliseconds. */
  maxStockAgeMs: number;
  /** Maximum service distance configured for this store network, in kilometres. */
  maxDeliveryDistanceKm: number;
};

export type StoreIneligibilityReason =
  | "EMPTY_REQUEST"
  | "INVALID_REQUEST"
  | "INVALID_POLICY"
  | "INVALID_CURRENT_TIME"
  | "INVALID_CUSTOMER_LOCATION"
  | "INACTIVE"
  | "INVALID_STORE_LOCATION"
  | "CAPACITY_UNAVAILABLE"
  | "INVALID_TIME_ZONE"
  | "INVALID_OPENING_HOURS"
  | "CLOSED"
  | "STOCK_UNVERIFIED"
  | "STOCK_STALE"
  | "STOCK_TIMESTAMP_INVALID"
  | "INSUFFICIENT_STOCK"
  | "OUTSIDE_DELIVERY_RANGE";

export type StoreEligibilityResult =
  | { eligible: true; distanceKm: number }
  | { eligible: false; reason: StoreIneligibilityReason; distanceKm: number | null };

const WEEKDAY_BY_INTL_LABEL: Record<string, StoreWeekday> = {
  Sun: "sun",
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
};

function isValidCoordinate(latitude: number, longitude: number): boolean {
  return Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;
}

function parseClock(value: string): number | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function getStoreLocalTime(
  instant: Date,
  timeZone: string
): { weekday: StoreWeekday; minuteOfDay: number } | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(instant);
    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const weekday = WEEKDAY_BY_INTL_LABEL[values.weekday];
    const hour = Number(values.hour);
    const minute = Number(values.minute);
    if (!weekday || !Number.isInteger(hour) || !Number.isInteger(minute)) return null;
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
    return { weekday, minuteOfDay: hour * 60 + minute };
  } catch {
    return null;
  }
}

function isOpenAt(
  store: StoreRoutingRecord,
  instant: Date
): boolean | "INVALID_TIME_ZONE" | "INVALID_OPENING_HOURS" {
  const localTime = getStoreLocalTime(instant, store.timeZone);
  if (!localTime) return "INVALID_TIME_ZONE";

  const window = store.openingHours?.[localTime.weekday];
  if (!window) return false;

  const opensAt = parseClock(window.opensAt);
  const closesAt = parseClock(window.closesAt);
  if (opensAt === null || closesAt === null || closesAt <= opensAt) {
    return "INVALID_OPENING_HOURS";
  }

  return localTime.minuteOfDay >= opensAt && localTime.minuteOfDay < closesAt;
}

/** Great-circle distance using the Haversine formula. */
export function calculateDistanceKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): number {
  const earthRadiusKm = 6371.0088;
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(to.latitude - from.latitude);
  const longitudeDelta = radians(to.longitude - from.longitude);
  const fromLatitude = radians(from.latitude);
  const toLatitude = radians(to.latitude);

  const haversine = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(fromLatitude) * Math.cos(toLatitude) *
    Math.sin(longitudeDelta / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

/**
 * A store is eligible only when its location, opening-hours, capacity and
 * stock snapshot are all usable for the entire requested cart.
 *
 * This is a client-side routing aid, not an inventory reservation or order
 * acceptance. A trusted backend must re-check all conditions before commit.
 */
export function evaluateStoreEligibility(
  store: StoreRoutingRecord,
  customerLocation: { latitude: number; longitude: number },
  requestedItems: readonly StoreRoutingItem[],
  now: Date,
  policy: StoreRoutingPolicy
): StoreEligibilityResult {
  if (!requestedItems.length) return { eligible: false, reason: "EMPTY_REQUEST", distanceKm: null };
  if (!Number.isFinite(now.getTime())) {
    return { eligible: false, reason: "INVALID_CURRENT_TIME", distanceKm: null };
  }

  // Aggregate repeated SKU lines before checking inventory. Otherwise two
  // duplicate lines could each pass against the same stock quantity.
  const requestedQuantities = new Map<string, number>();
  for (const item of requestedItems) {
    if (
      typeof item.productId !== "string" ||
      item.productId.length === 0 ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      return { eligible: false, reason: "INVALID_REQUEST", distanceKm: null };
    }

    const totalQuantity = (requestedQuantities.get(item.productId) ?? 0) + item.quantity;
    if (!Number.isSafeInteger(totalQuantity)) {
      return { eligible: false, reason: "INVALID_REQUEST", distanceKm: null };
    }
    requestedQuantities.set(item.productId, totalQuantity);
  }
  if (
    !Number.isFinite(policy.maxStockAgeMs) ||
    policy.maxStockAgeMs <= 0 ||
    !Number.isFinite(policy.maxDeliveryDistanceKm) ||
    policy.maxDeliveryDistanceKm <= 0
  ) {
    return { eligible: false, reason: "INVALID_POLICY", distanceKm: null };
  }
  if (!isValidCoordinate(customerLocation.latitude, customerLocation.longitude)) {
    return { eligible: false, reason: "INVALID_CUSTOMER_LOCATION", distanceKm: null };
  }
  if (!store.isActive) return { eligible: false, reason: "INACTIVE", distanceKm: null };
  if (!isValidCoordinate(store.latitude, store.longitude)) {
    return { eligible: false, reason: "INVALID_STORE_LOCATION", distanceKm: null };
  }
  if (store.capacityStatus !== "ACCEPTING_ORDERS") {
    return { eligible: false, reason: "CAPACITY_UNAVAILABLE", distanceKm: null };
  }

  const distanceKm = calculateDistanceKm(customerLocation, {
    latitude: store.latitude,
    longitude: store.longitude,
  });
  if (distanceKm > policy.maxDeliveryDistanceKm) {
    return { eligible: false, reason: "OUTSIDE_DELIVERY_RANGE", distanceKm };
  }

  const openNow = isOpenAt(store, now);
  if (openNow === "INVALID_TIME_ZONE") {
    return { eligible: false, reason: "INVALID_TIME_ZONE", distanceKm };
  }
  if (openNow === "INVALID_OPENING_HOURS") {
    return { eligible: false, reason: "INVALID_OPENING_HOURS", distanceKm };
  }
  if (!openNow) return { eligible: false, reason: "CLOSED", distanceKm };

  if (!store.stockVerifiedAt) {
    return { eligible: false, reason: "STOCK_UNVERIFIED", distanceKm };
  }
  // Inventory verification timestamps must carry an explicit UTC/offset
  // designator; parsing a timezone-less string would vary by client locale.
  const hasExplicitTimeZone =
    typeof store.stockVerifiedAt === "string" &&
    /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?(?:Z|[+-]\\d{2}:\\d{2})$/.test(store.stockVerifiedAt);
  const stockTimestamp = hasExplicitTimeZone ? Date.parse(store.stockVerifiedAt) : NaN;
  if (!Number.isFinite(stockTimestamp) || stockTimestamp > now.getTime()) {
    return { eligible: false, reason: "STOCK_TIMESTAMP_INVALID", distanceKm };
  }
  if (now.getTime() - stockTimestamp > policy.maxStockAgeMs) {
    return { eligible: false, reason: "STOCK_STALE", distanceKm };
  }

  const hasAllRequestedStock = Array.from(requestedQuantities.entries()).every(([productId, quantity]) => {
    const available = store.availableStockByProductId?.[productId];
    return Number.isSafeInteger(available) && available >= quantity;
  });
  if (!hasAllRequestedStock) {
    return { eligible: false, reason: "INSUFFICIENT_STOCK", distanceKm };
  }

  return { eligible: true, distanceKm };
}

/** Return only eligible stores, nearest first; ties are stable by store ID. */
export function findNearestEligibleStores(
  stores: readonly StoreRoutingRecord[],
  customerLocation: { latitude: number; longitude: number },
  requestedItems: readonly StoreRoutingItem[],
  now: Date,
  policy: StoreRoutingPolicy
): Array<StoreRoutingRecord & { distanceKm: number }> {
  return stores
    .flatMap((store) => {
      const result = evaluateStoreEligibility(store, customerLocation, requestedItems, now, policy);
      return result.eligible ? [{ ...store, distanceKm: result.distanceKm }] : [];
    })
    .sort((left, right) =>
      left.distanceKm - right.distanceKm || left.id.localeCompare(right.id)
    );
}
