/** Sikar-only COD pilot launch configuration. */
export const PILOT_CITY = "Sikar" as const;
export const PILOT_STATE = "Rajasthan" as const;
export const PAYMENT_MODE = "cod_only" as const;
export const FULFILLMENT_MODE = "manual_seller_rider" as const;

/** Public customer configuration. Internal sourcing-store details and seller contact data are never exported here. */
export const PILOT_STORE_ADDRESS: string | null = null;
export const PILOT_STORE_COORDINATES: { latitude: number; longitude: number } | null = null;
export const PILOT_STORE_LOCATION_STATUS = "awaiting_owner_confirmation" as const;

/**
 * Accepts a customer-entered delivery address or locality string. Serviceability
 * is a pilot-area hint only; the seller still confirms the exact address, stock
 * and delivery capability before dispatch.
 */
export function isSikarServiceable(location: string | null | undefined): boolean {
  if (typeof location !== "string" || !location.trim()) return false;
  const value = location.trim().toLocaleLowerCase("en-IN");
  const hasSikarName = /(^|[^a-z])sikar([^a-z]|$)/i.test(value) || value.includes("सीकर");
  const hasSikarPinPrefix = /(?:^|[^0-9])332(?:[0-9]{3})?(?=$|[^0-9])/.test(value);
  return hasSikarName || hasSikarPinPrefix;
}
