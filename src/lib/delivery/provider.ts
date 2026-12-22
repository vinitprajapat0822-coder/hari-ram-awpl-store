import type { DeliveryOrderPatch } from "@/types/order";

export interface RiderAssignmentInput {
  riderName: string;
  riderPhone: string;
  vehicleDetails: string;
  assignedAt: string;
}

export interface DeliveryCompletionInput {
  deliveredAt: string;
  deliveryOtp?: string | null;
  deliveryNote?: string | null;
}

/** Existing manual/status adapter contract. Implementations return patches;
 * authenticated application code remains responsible for persistence and RLS.
 */
export interface DeliveryProvider {
  readonly id: string;
  assignRider(input: RiderAssignmentInput): DeliveryOrderPatch;
  markOutForDelivery(at: string): DeliveryOrderPatch;
  markDelivered(input: DeliveryCompletionInput): DeliveryOrderPatch;
}

export type ExternalDeliveryPartner =
  | "porter_enterprise"
  | "shiprocket_quick"
  | "borzo";

export interface DeliveryRoutePoint {
  address: string;
  latitude?: number;
  longitude?: number;
}

export interface DeliveryBookingRequest {
  orderId: string;
  orderCode: string;
  pickup: DeliveryRoutePoint;
  dropoff: DeliveryRoutePoint;
  distanceKm: number;
  weightKg: number;
}

/** Secrets are supplied only by server-side configuration (Supabase secrets).
 * Never construct this object in a browser component or persist credentials.
 */
export interface DeliveryBookingConfig {
  partner: ExternalDeliveryPartner;
  apiBaseUrl?: string;
  apiKey?: string;
  merchantId?: string;
  minDistanceKm?: number;
  maxDistanceKm?: number;
  maxWeightKg?: number;
}

export interface DeliveryBookingReceipt {
  bookingId: string;
  status?: string;
}
