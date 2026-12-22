import { manualDeliveryProvider } from "../manualProvider";
import type {
  DeliveryBookingConfig,
  DeliveryBookingRequest,
  DeliveryProvider,
} from "../provider";
import {
  ExternalHyperlocalAdapter,
  type ExternalBookingTransport,
  type ExternalBookingFailureReason,
} from "./externalHyperlocalAdapter";

export interface DeliveryRoutingDecision {
  providerId: string;
  fallback_to_manual: boolean;
  requires_manual_assignment: boolean;
  bookingId?: string;
  reason?: ExternalBookingFailureReason;
}

/** Routes an attempted external booking and always returns a safe manual path
 * when configuration, eligibility, adapter wiring or booking fails.
 */
export class DeliveryRouter {
  constructor(
    private readonly externalAdapter = new ExternalHyperlocalAdapter(),
    private readonly manualProvider: DeliveryProvider = manualDeliveryProvider,
  ) {}

  async bookDelivery(
    request: DeliveryBookingRequest,
    config?: DeliveryBookingConfig | null,
    transport?: ExternalBookingTransport,
  ): Promise<DeliveryRoutingDecision> {
    const result = await this.externalAdapter.bookDelivery(request, config, transport);
    if (result.ok) {
      return {
        providerId: result.partner,
        fallback_to_manual: false,
        requires_manual_assignment: false,
        bookingId: result.bookingId,
      };
    }

    return {
      providerId: this.manualProvider.id,
      fallback_to_manual: true,
      requires_manual_assignment: true,
      reason: result.reason,
    };
  }
}

export const deliveryRouter = new DeliveryRouter();
