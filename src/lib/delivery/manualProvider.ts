import type { DeliveryProvider } from "@/lib/delivery/provider";
import type { DeliveryOrderPatch } from "@/types/order";

/** Stable internal marker used to identify seller self-delivery without rider details. */
export const SELF_DELIVERY_NOTE = "SELF_DELIVERY";

/** Phase 5 manual dispatch implementation. No third-party API or API key is used. */
export class ManualDeliveryProvider implements DeliveryProvider {
  readonly id = "manual";

  assignRider(input: {
    riderName: string; riderPhone: string; vehicleDetails: string; assignedAt: string;
  }): DeliveryOrderPatch {
    return {
      delivery_provider: this.id,
      rider_name: input.riderName.trim(),
      rider_phone: input.riderPhone.trim(),
      vehicle_details: input.vehicleDetails.trim(),
      rider_assigned_at: input.assignedAt,
      updated_at: input.assignedAt,
    };
  }

  markOutForDelivery(at: string): DeliveryOrderPatch {
    return { delivery_provider: this.id, status: "out_for_delivery", out_for_delivery_at: at, updated_at: at };
  }

  markSelfDelivery(at: string): DeliveryOrderPatch {
    return {
      delivery_provider: this.id,
      status: "out_for_delivery",
      rider_name: null,
      rider_phone: null,
      vehicle_details: null,
      rider_assigned_at: null,
      out_for_delivery_at: at,
      delivery_note: SELF_DELIVERY_NOTE,
      updated_at: at,
    };
  }

  markDelivered(input: {
    deliveredAt: string; deliveryOtp?: string | null; deliveryNote?: string | null;
  }): DeliveryOrderPatch {
    return {
      delivery_provider: this.id,
      status: "delivered",
      delivery_otp: input.deliveryOtp?.trim() || null,
      delivery_note: input.deliveryNote?.trim() || null,
      delivered_at: input.deliveredAt,
      updated_at: input.deliveredAt,
    };
  }
}
export const manualDeliveryProvider = new ManualDeliveryProvider();
