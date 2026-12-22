import type {
  DeliveryBookingConfig,
  DeliveryBookingReceipt,
  DeliveryBookingRequest,
  ExternalDeliveryPartner,
} from "../provider";

export type ExternalBookingFailureReason =
  | "credentials_missing"
  | "invalid_configuration"
  | "service_rules_not_matched"
  | "provider_adapter_not_configured"
  | "booking_failed";

export type ExternalBookingResult =
  | {
      ok: true;
      partner: ExternalDeliveryPartner;
      bookingId: string;
      status?: string;
    }
  | {
      ok: false;
      partner?: ExternalDeliveryPartner;
      reason: ExternalBookingFailureReason;
    };

/** Provider-specific request mapping is injected only by a server-side
 * integration. This generic scaffold deliberately does not guess partner
 * endpoints, payloads, authentication schemes or API capabilities.
 */
export type ExternalBookingTransport = (
  request: DeliveryBookingRequest,
  config: DeliveryBookingConfig,
) => Promise<DeliveryBookingReceipt>;

export class ExternalHyperlocalAdapter {
  async bookDelivery(
    request: DeliveryBookingRequest,
    config?: DeliveryBookingConfig | null,
    transport?: ExternalBookingTransport,
  ): Promise<ExternalBookingResult> {
    if (!config?.apiKey?.trim() || !config.apiBaseUrl?.trim()) {
      return { ok: false, partner: config?.partner, reason: "credentials_missing" };
    }

    let endpoint: URL;
    try {
      endpoint = new URL(config.apiBaseUrl);
    } catch {
      return { ok: false, partner: config.partner, reason: "invalid_configuration" };
    }
    if (endpoint.protocol !== "https:") {
      return { ok: false, partner: config.partner, reason: "invalid_configuration" };
    }

    if (!Number.isFinite(request.distanceKm) || request.distanceKm < 0
      || !Number.isFinite(request.weightKg) || request.weightKg <= 0
      || (config.minDistanceKm !== undefined && request.distanceKm < config.minDistanceKm)
      || (config.maxDistanceKm !== undefined && request.distanceKm > config.maxDistanceKm)
      || (config.maxWeightKg !== undefined && request.weightKg > config.maxWeightKg)) {
      return { ok: false, partner: config.partner, reason: "service_rules_not_matched" };
    }

    // A real transport must be added only after the selected partner's current
    // official API contract, account entitlements and request schema are verified.
    if (!transport) {
      return { ok: false, partner: config.partner, reason: "provider_adapter_not_configured" };
    }

    try {
      const receipt = await transport(request, config);
      if (!receipt || typeof receipt.bookingId !== "string" || !receipt.bookingId.trim()) {
        return { ok: false, partner: config.partner, reason: "booking_failed" };
      }
      return {
        ok: true,
        partner: config.partner,
        bookingId: receipt.bookingId,
        status: receipt.status,
      };
    } catch {
      // Do not leak provider response bodies, secrets or network errors to callers.
      return { ok: false, partner: config.partner, reason: "booking_failed" };
    }
  }
}
