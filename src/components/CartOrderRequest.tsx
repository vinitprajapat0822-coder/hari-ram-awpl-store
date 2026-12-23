"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { generateWhatsAppMessage, getWhatsAppUrl, type CartItem, type UserDetails } from "@/store/useStore";
import type { OrderLanguage } from "@/types/order";
import { createOrderRequest } from "@/lib/orders/service";
import { useLanguage } from "@/i18n/useLanguage";
import { mockStores } from "@/data/mockStores";
import { getLocalizedStoreLabels } from "@/lib/stores/labels";
import { en } from "@/i18n/en";
import { hi } from "@/i18n/hi";
import { isSikarServiceable } from "@/config/pilot";
import WhatsAppLanguageToggle from "@/components/WhatsAppLanguageToggle";
import type { AddressLabel } from "@/components/cart/AddressLandmarkComposer";
import { useAuthGate } from "@/components/auth/AuthGateProvider";

type Props = {
  cart: CartItem[];
  user: UserDetails;
  total: number;
  language: OrderLanguage;
  onLanguageChange: (language: OrderLanguage) => void;
  selectedStoreId: string | null;
  landmark: string;
  addressLabel: AddressLabel;
};

export default function CartOrderRequest({ cart, user, total, language, onLanguageChange, selectedStoreId, landmark, addressLabel }: Props) {
  const { t } = useLanguage();
  const { user: authUser, openAuthGate } = useAuthGate();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const hasDeliveryAddress = Boolean(user.address.trim());
  const inSikarPilot = isSikarServiceable(user.address);

  const handleRequest = async () => {
    if (submitting || cart.length === 0) return;
    if (!authUser) { openAuthGate("checkout"); return; }
    if (!user.name.trim() || !user.phone.trim() || !user.address.trim()) {
      router.push("/profile?from=checkout");
      return;
    }
    if (!inSikarPilot) {
      setError(t("sikarOutsideAreaNotice"));
      return;
    }

    if (!getWhatsAppUrl("")) {
      setError(t("whatsappDestinationUnavailable"));
      return;
    }

    setSubmitting(true);
    setError("");
    const selectedDemoStore = mockStores.find((store) => store.id === selectedStoreId && store.isMock);
    const labels = language === "hi" ? hi : en;
    const localizedStore = selectedDemoStore ? getLocalizedStoreLabels(selectedDemoStore, language) : null;
    const storeReference = localizedStore
      ? localizedStore.name + " (" + localizedStore.city + ", " + localizedStore.state + ")"
      : null;

    // Open a tab in the click gesture so popup blockers do not suppress the
    // later pre-filled WhatsApp enquiry after the asynchronous order request.
    const whatsappWindow = window.open("about:blank", "_blank");
    if (whatsappWindow) whatsappWindow.opener = null;

    try {
      const result = await createOrderRequest({
        customerName: user.name,
        customerPhone: user.phone,
        deliveryAddress: user.address,
        deliveryLandmark: landmark.trim(),
        deliveryAddressLabel: addressLabel,
        language,
        items: cart.map((item) => ({
          productId: item.product.id,
          productName: language === "hi" && item.product.nameHi ? item.product.nameHi : item.product.name,
          packSize: item.product.qty || "",
          qty: item.quantity,
          unitMrp: item.product.mrp,
        })),
        demoStoreReference: storeReference,
      });

      const baseMessage = generateWhatsAppMessage(cart, user, total, language, { landmark, addressLabel });
      const storeContext = storeReference
        ? "\n\n" + labels.demoStoreEnquiryLabel + ": " + storeReference + "\n" + labels.demoStoreEnquiryDisclaimer
        : "";
      const statusContext = language === "hi"
        ? "\n\nऑर्डर अनुरोध कोड: " + result.order.order_code + "\nस्थिति: लंबित पुष्टि\n" + (result.mode === "demo" ? labels.orderDemoDisclaimer : labels.orderPersistedDisclaimer)
        : "\n\nOrder request code: " + result.order.order_code + "\nStatus: Pending confirmation\n" + (result.mode === "demo" ? labels.orderDemoDisclaimer : labels.orderPersistedDisclaimer);
      const whatsappUrl = getWhatsAppUrl(baseMessage + storeContext + statusContext);
      if (!whatsappUrl) throw new Error("WhatsApp destination is not configured");

      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.location.href = whatsappUrl;
      } else {
        window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      }

      router.push("/orders?code=" + encodeURIComponent(result.order.order_code));
    } catch {
      if (whatsappWindow && !whatsappWindow.closed) whatsappWindow.close();
      setError(t("orderRequestFailed"));
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-3">
      <div data-testid="order-request-cod-notice" className="mb-3 rounded-xl border border-teal-100/20 bg-teal-100/[0.06] p-3">
        <span className="inline-flex rounded-full border border-teal-100/25 bg-teal-100/10 px-2.5 py-1 text-[10px] font-extrabold text-teal-50">{t("paymentCodOnlyLabel")}</span>
        <p className="mt-2 text-xs font-semibold leading-5 text-white">{t("paymentCodDirectSeller")}</p>
        {hasDeliveryAddress && <p data-testid="order-request-sikar-notice" className="mt-2 text-[10px] leading-5 text-amber-50/85">{inSikarPilot ? t("sikarServiceableNotice") : t("sikarOutsideAreaNotice")}</p>}
      </div>
      <WhatsAppLanguageToggle value={language} onChange={onLanguageChange} />
      <button
        type="button"
        data-testid="send-order-whatsapp"
        onClick={handleRequest}
        disabled={submitting || cart.length === 0 || (hasDeliveryAddress && !inSikarPilot)}
        className="focus-visible:amber mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-amber-200/30 bg-amber-200/10 px-4 py-3 text-sm font-extrabold text-amber-50 transition-colors hover:bg-amber-200/15 disabled:cursor-wait disabled:opacity-60"
      >
        <MessageCircle size={18} aria-hidden="true" />
        {submitting ? t("requestOrderLoading") : t("continueWhatsApp")}
      </button>
      <p className="mt-2 text-[10px] leading-5 text-white/70">{t("authGateCheckout")}</p>
      {error && <p role="alert" className="mt-2 text-xs text-rose-200">{error}</p>}
    </div>
  );
}
