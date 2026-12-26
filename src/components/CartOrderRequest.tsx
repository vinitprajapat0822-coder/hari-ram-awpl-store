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
import type { StoreLocation } from "@/types/store";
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
  location: StoreLocation | null;
};

function makeEnquiryCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * alphabet.length);
  }
  return "ENQ-" + Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

export default function CartOrderRequest({
  cart, user, total, language, onLanguageChange, selectedStoreId, landmark, addressLabel, location,
}: Props) {
  const { t } = useLanguage();
  const { user: authUser, openAuthGate } = useAuthGate();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const locationAddress = [location?.address, location?.city, location?.pincode].filter(Boolean).join(", ");
  const resolvedAddress = locationAddress || user.address.trim();
  const hasDeliveryAddress = Boolean(resolvedAddress);
  const inSikarPilot = isSikarServiceable(resolvedAddress);
  const isExactGps = location?.source === "gps" && location.coordinateAccuracy === "gps"
    && typeof location.lat === "number" && typeof location.lng === "number";

  const handleRequest = async () => {
    if (submitting || cart.length === 0) return;
    if (!authUser) { openAuthGate("checkout"); return; }
    if (!user.name.trim() || !user.phone.trim() || !hasDeliveryAddress) {
      router.push("/profile?from=checkout");
      return;
    }
    if (!getWhatsAppUrl("")) {
      setError(t("whatsappDestinationUnavailable"));
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");
    const customerForMessage = { ...user, address: resolvedAddress };
    const baseMessage = generateWhatsAppMessage(cart, customerForMessage, total, language, { landmark, addressLabel });
    const selectedDemoStore = mockStores.find((store) => store.id === selectedStoreId && store.isMock);
    const labels = language === "hi" ? hi : en;
    const localizedStore = selectedDemoStore ? getLocalizedStoreLabels(selectedDemoStore, language) : null;
    const storeReference = localizedStore
      ? localizedStore.name + " (" + localizedStore.city + ", " + localizedStore.state + ")"
      : null;
    const storeContext = storeReference
      ? "\n\n" + labels.demoStoreEnquiryLabel + ": " + storeReference + "\n" + labels.demoStoreEnquiryDisclaimer
      : "";
    const whatsappWindow = window.open("about:blank", "_blank");
    if (whatsappWindow) whatsappWindow.opener = null;

    try {
      if (!inSikarPilot) {
        const enquiryCode = makeEnquiryCode();
        const enquiryContext = language === "hi"
          ? "\n\nपूछताछ संदर्भ: " + enquiryCode + "\nयह पता अभी सीकर COD पायलट क्षेत्र से बाहर है। यह WhatsApp उत्पाद/डिलीवरी पूछताछ है; AWPL COD ऑर्डर अभी नहीं बनाया गया है।"
          : "\n\nEnquiry reference: " + enquiryCode + "\nThis address is outside the current Sikar COD pilot. This is a WhatsApp product/delivery enquiry; no AWPL COD order has been created.";
        const enquiryUrl = getWhatsAppUrl(enquiryContext + "\n\n" + baseMessage + storeContext);
        if (!enquiryUrl) throw new Error("WhatsApp destination is not configured");
        if (whatsappWindow && !whatsappWindow.closed) whatsappWindow.location.href = enquiryUrl;
        else window.open(enquiryUrl, "_blank", "noopener,noreferrer");
        setNotice(language === "hi"
          ? enquiryCode + " · WhatsApp पूछताछ तैयार है।"
          : enquiryCode + " · WhatsApp enquiry is ready.");
        setSubmitting(false);
        return;
      }

      const result = await createOrderRequest({
        customerName: user.name,
        customerPhone: user.phone,
        deliveryAddress: resolvedAddress,
        deliveryLandmark: landmark.trim(),
        customerLandmark: landmark.trim(),
        deliveryAddressLabel: addressLabel,
        customerLat: isExactGps ? location?.lat ?? null : null,
        customerLng: isExactGps ? location?.lng ?? null : null,
        customerCity: location?.city || null,
        customerPinCode: /^\d{6}$/.test(location?.pincode ?? "") ? location?.pincode ?? null : null,
        customerLocality: location?.address || null,
        language,
        items: cart.map((item) => ({
          productId: item.product.id,
          productName: language === "hi" && item.product.nameHi ? item.product.nameHi : item.product.name,
          packSize: item.product.qty || "",
          qty: item.quantity,
          unitMrp: item.product.mrp,
          unitOfferPrice: item.product.offerPrice,
        })),
        demoStoreReference: storeReference,
      });

      const statusContext = language === "hi"
        ? "\n\nऑर्डर अनुरोध कोड: " + result.order.order_code + "\nस्थिति: लंबित पुष्टि\n" + (result.mode === "demo" ? labels.orderDemoDisclaimer : labels.orderPersistedDisclaimer)
        : "\n\nOrder request code: " + result.order.order_code + "\nStatus: Pending confirmation\n" + (result.mode === "demo" ? labels.orderDemoDisclaimer : labels.orderPersistedDisclaimer);
      const whatsappUrl = getWhatsAppUrl(baseMessage + storeContext + statusContext);
      if (!whatsappUrl) throw new Error("WhatsApp destination is not configured");
      if (whatsappWindow && !whatsappWindow.closed) whatsappWindow.location.href = whatsappUrl;
      else window.open(whatsappUrl, "_blank", "noopener,noreferrer");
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
        <span data-testid="checkout-eligibility" className="inline-flex rounded-full border border-teal-100/25 bg-teal-100/10 px-2.5 py-1 text-[10px] font-extrabold text-teal-50">
          {inSikarPilot ? t("paymentCodOnlyLabel") : t("sendEnquiry")}
        </span>
        <p className="mt-2 text-xs font-semibold leading-5 text-white">
          {inSikarPilot ? t("paymentCodDirectSeller") : t("sikarOutsideAreaNotice")}
        </p>
        {hasDeliveryAddress && (
          <p data-testid="order-request-sikar-notice" className="mt-2 text-[10px] leading-5 text-amber-50/85">
            {inSikarPilot ? t("sikarServiceableNotice") : t("sikarOutsideAreaNotice")}
          </p>
        )}
      </div>
      <WhatsAppLanguageToggle value={language} onChange={onLanguageChange} />
      <button
        type="button"
        data-testid="send-order-whatsapp"
        onClick={handleRequest}
        disabled={submitting || cart.length === 0}
        className="focus-visible:amber mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-amber-200/30 bg-amber-200/10 px-4 py-3 text-sm font-extrabold text-amber-50 transition-colors hover:bg-amber-200/15 disabled:cursor-wait disabled:opacity-60"
      >
        <MessageCircle size={18} aria-hidden="true" />
        {submitting ? t("requestOrderLoading") : inSikarPilot ? t("placeCodOrder") : t("sendEnquiry")}
      </button>
      <p className="mt-2 text-[10px] leading-5 text-white/70">{t("authGateCheckout")}</p>
      {notice && <p data-testid="checkout-enquiry-status" role="status" className="mt-2 text-xs text-teal-100">{notice}</p>}
      {error && <p role="alert" className="mt-2 text-xs text-rose-200">{error}</p>}
    </div>
  );
}
