import type { StoreRoutingRecord } from "@/lib/store-routing";

/**
 * Empty by design until the business owner supplies verifiable branch records:
 * exact address/coordinates, time zone, opening hours, current stock source,
 * inventory verification timestamp and order-capacity status.
 *
 * Never add guessed store locations, stock or opening hours here. This module
 * is public static data in the GitHub Pages build and must contain no private
 * customer or seller credentials.
 */
export const awplStoreRegistry: StoreRoutingRecord[] = [];
