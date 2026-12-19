import type { StoreRoutingPolicy } from "@/lib/store-routing";

/**
 * Routing cannot be enabled until the owner approves inventory freshness and
 * delivery-distance rules for the actual store network. Null keeps the feature
 * safely in informational mode rather than guessing operational thresholds.
 */
export const storeRoutingPolicy: StoreRoutingPolicy | null = null;
