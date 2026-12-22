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

/** Adapter contract. Provider code creates order patches; the dashboard persists
 * them through the authenticated Supabase client under existing store RLS.
 */
export interface DeliveryProvider {
  readonly id: string;
  assignRider(input: RiderAssignmentInput): DeliveryOrderPatch;
  markOutForDelivery(at: string): DeliveryOrderPatch;
  markDelivered(input: DeliveryCompletionInput): DeliveryOrderPatch;
}
