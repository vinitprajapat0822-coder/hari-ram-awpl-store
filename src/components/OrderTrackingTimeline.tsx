"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2, ClipboardCheck, Package, PackageCheck, Store, Truck,
  XCircle, Copy, MessageCircle, ShoppingBag, Truck, Phone, type LucideIcon,
} from "lucide-react";
import type { OrderRecord, OrderStatus } from "@/types/order";
import { useLanguage } from "@/i18n/useLanguage";
import { getWhatsAppUrl, useStore as useCartStore } from "@/store/useStore";
import { products } from "@/data/products";

type Props = { order: OrderRecord };

const STEPS: Array<{
  status: Exclude<OrderStatus, "cancelled">;
  title: "statusPending" | "statusConfirmed" | "statusPacked" | "statusReadyForPickup" | "statusOutForDelivery" | "statusDelivered";
  subtitle: "trackingPendingSubtitle" | "trackingConfirmedSubtitle" | "trackingPackedSubtitle" | "trackingReadySubtitle" | "trackingOutForDeliverySubtitle" | "trackingDeliveredSubtitle";
  Icon: LucideIcon;
}> = [
  { status: "pending", title: "statusPending", subtitle: "trackingPendingSubtitle", Icon: ClipboardCheck },
  { status: "confirmed", title: "statusConfirmed", subtitle: "trackingConfirmedSubtitle", Icon: Store },
  { status: "packed", title: "statusPacked", subtitle: "trackingPackedSubtitle", Icon: Package },
  { status: "ready_for_pickup", title: "statusReadyForPickup", subtitle: "trackingReadySubtitle", Icon: PackageCheck },
  { status: "out_for_delivery", title: "statusOutForDelivery", subtitle: "trackingOutForDeliverySubtitle", Icon: Truck },
  { status: "delivered", title: "statusDelivered", subtitle: "trackingDeliveredSubtitle", Icon: CheckCircle2 },
];

const STATUS_TITLE: Record<OrderStatus, "statusPending" | "statusConfirmed" | "statusPacked" | "statusReadyForPickup" | "statusOutForDelivery" | "statusDelivered" | "statusCancelled"> = {
  pending: "statusPending",
  confirmed: "statusConfirmed",
  packed: "statusPacked",
  ready_for_pickup: "statusReadyForPickup",
  out_for_delivery: "statusOutForDelivery",
  delivered: "statusDelivered",
  cancelled: "statusCancelled",
};

export default function OrderTrackingTimeline({ order }: Props) {
  const { t, lang, formatDate } = useLanguage();
  const addToCart = useCartStore((state) => state.addToCart);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const [feedback, setFeedback] = useState("");

  const history = useMemo(
    () => [...(order.order_status_history ?? [])].sort(
      (left, right) => new Date(left.created_at).getTime() - new Date(right.created_at).getTime(),
    ),
    [order.order_status_history],
  );
  const lastNonCancelled = [...history].reverse().find((entry) => entry.status !== "cancelled");
  const effectiveStatus = order.status === "cancelled" ? (lastNonCancelled?.status ?? "pending") : order.status;
  const currentIndex = Math.max(0, STEPS.findIndex((step) => step.status === effectiveStatus));
  const cancelledAt = history.find((entry) => entry.status === "cancelled");
  const supportMessage = lang === "hi"
    ? `नमस्ते, मुझे अपने ऑर्डर ${order.order_code} के बारे में सहायता चाहिए। कृपया वर्तमान स्थिति बताएं।`
    : `Hello, I need help with order ${order.order_code}. Please share the latest status.`;

  const shareTrackingLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setFeedback(t("trackingLinkCopied"));
    } catch {
      setFeedback(t("trackingLinkCopyFailed"));
    }
  };

  const reorderAvailableItems = () => {
    const available = order.order_items.flatMap((item) => {
      const product = products.find((candidate) =>
        candidate.id === item.product_id
        && candidate.status === "VERIFIED"
        && Number.isFinite(candidate.mrp)
        && candidate.mrp > 0,
      );
      return product && item.qty > 0
        ? [{ product, quantity: Math.min(99, Math.floor(item.qty)) }]
        : [];
    });
    if (available.length === 0) {
      setFeedback(t("reorderUnavailable"));
      return;
    }

    available.forEach(({ product, quantity }) => {
      const existing = useCartStore.getState().cart.find((item) => item.product.id === product.id);
      addToCart(product);
      updateQuantity(product.id, Math.min(99, (existing?.quantity ?? 0) + quantity));
    });
    setFeedback(t("reorderAdded"));
  };

  const currency = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  });

  return (
    <section className="space-y-4" aria-label={t("orderStatusTimeline")}>
      <div data-testid="tracking-header" className="glass-card rounded-[22px] p-5 sm:p-6">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-200/80">{t("orderCode")}</p>
            <p className="mt-1 break-all text-xl font-black tracking-tight text-white sm:text-2xl">{order.order_code}</p>
          </div>
          <span data-testid="tracking-status" className={order.status === "cancelled"
            ? "rounded-full border border-rose-200/30 bg-rose-300/10 px-3 py-1.5 text-xs font-bold text-rose-100"
            : "rounded-full border border-teal-100/25 bg-teal-100/10 px-3 py-1.5 text-xs font-bold text-teal-50"}>
            {t(STATUS_TITLE[order.status])}
          </span>
        </div>
        <p className="mt-3 text-xs text-white/65">{t("orderRequestedAt")}: {formatDate(order.created_at)}</p>
        <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2.5 text-xs leading-5 text-white/75">
          {order.mode === "demo"
            ? t("trackingDemoNote")
            : order.store_id
              ? t("trackingNoEta")
              : t("trackingAwaitingAssignment")}
        </p>
        {order.mode === "demo" && (
          <span className="mt-3 inline-flex rounded-full border border-amber-200/30 bg-amber-200/10 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-amber-100">{t("orderDemoLabel")}</span>
        )}
      </div>

      <div className="glass-card rounded-[22px] p-5 sm:p-6">
        <h2 className="text-base font-extrabold text-white">{t("orderStatusTimeline")}</h2>
        <ol data-testid="tracking-timeline" className="mt-5 space-y-0">
          {STEPS.map((step, index) => {
            const complete = index < currentIndex || (order.status === "delivered" && index === currentIndex);
            const current = order.status !== "cancelled" && index === currentIndex;
            const Icon = complete ? CheckCircle2 : step.Icon;
            const entry = history.find((item) => item.status === step.status);
            const deliveryTimestamp = step.status === "out_for_delivery"
              ? order.out_for_delivery_at
              : step.status === "delivered" ? order.delivered_at : null;
            const timestamp = entry?.created_at ?? deliveryTimestamp ?? (step.status === "pending" ? order.created_at : null);
            return (
              <motion.li
                key={step.status}
                data-testid={`timeline-step-${step.status}`}
                data-step-state={complete ? "complete" : current ? "current" : "upcoming"}
                initial={{ opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.025 }}
                className="relative flex min-w-0 gap-3 pb-5 last:pb-0"
              >
                {index < STEPS.length - 1 && <span aria-hidden="true" className={`absolute left-[15px] top-8 h-[calc(100%-1rem)] w-px ${complete ? "bg-teal-200/45" : "bg-white/10"}`} />}
                <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border ${complete
                  ? "border-teal-100/30 bg-teal-100/15 text-teal-100"
                  : current
                    ? "border-cyan-100/45 bg-cyan-100/15 text-cyan-50 shadow-[0_0_20px_rgba(103,232,249,0.12)]"
                    : "border-white/15 bg-white/[0.035] text-white/40"}`}>
                  <Icon size={15} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className={`text-sm font-bold ${complete || current ? "text-white" : "text-white/55"}`}>{t(step.title)}</p>
                    {current && <span className="rounded-full bg-cyan-100/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-cyan-100">{t("trackingCurrent")}</span>}
                  </div>
                  <p className="mt-1 text-xs leading-5 text-white/60">{t(step.subtitle)}</p>
                  {timestamp && (complete || current) && <p className="mt-1 text-[10px] text-white/45">{formatDate(timestamp)}</p>}
                </div>
              </motion.li>
            );
          })}
          <AnimatePresence>
            {order.status === "cancelled" && (
              <motion.li
                key="cancelled"
                data-testid="timeline-cancelled"
                initial={{ opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-2 flex min-w-0 gap-3 rounded-xl border border-rose-200/25 bg-rose-300/[0.07] p-3"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-rose-200/30 bg-rose-300/10 text-rose-100"><XCircle size={16} aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-rose-100">{t("trackingCancelledTitle")}</p>
                  <p className="mt-1 text-xs leading-5 text-rose-100/75">{t("trackingCancelledSubtitle")}</p>
                  {cancelledAt?.created_at && <p className="mt-1 text-[10px] text-rose-100/55">{formatDate(cancelledAt.created_at)}</p>}
                </div>
              </motion.li>
            )}
          </AnimatePresence>
        </ol>
      </div>


      {order.rider_name && (
        <div data-testid="rider-info-card" className="glass-card rounded-[22px] p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-white"><Truck size={16} className="text-teal-100" aria-hidden="true" />{t("riderInfo")}</h2>
          <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0"><p className="text-[10px] text-white/55">{t("riderName")}</p><p className="mt-1 break-words text-sm font-bold text-white">{order.rider_name}</p></div>
            {order.rider_phone && <div className="min-w-0"><p className="text-[10px] text-white/55">{t("riderPhone")}</p><a href={`tel:${order.rider_phone.replace(/[^0-9+]/g, "")}`} className="focus-visible:amber mt-1 inline-flex min-h-8 items-center gap-2 break-all text-sm font-semibold text-teal-100 underline underline-offset-2"><Phone size={13} aria-hidden="true" />{order.rider_phone}</a></div>}
            {order.vehicle_details && <div className="min-w-0 sm:col-span-2"><p className="text-[10px] text-white/55">{t("vehicleDetails")}</p><p className="mt-1 break-words text-sm text-white/85">{order.vehicle_details}</p></div>}
            {order.rider_assigned_at && <div className="min-w-0 sm:col-span-2"><p className="text-[10px] text-white/55">{t("riderAssignedMetadata")}</p><p className="mt-1 text-xs text-white/75">{formatDate(order.rider_assigned_at)}</p></div>}
            {order.delivery_note && <div className="min-w-0 sm:col-span-2"><p className="text-[10px] text-white/55">{t("deliveryNoteOptional")}</p><p className="mt-1 break-words text-sm leading-5 text-white/80">{order.delivery_note}</p></div>}
          </div>
          <p className="mt-4 border-t border-white/10 pt-3 text-[10px] leading-5 text-white/50">{t("deliveryManualDisclaimer")}</p>
        </div>
      )}

      <div className="grid gap-2 sm:grid-cols-3">
        <a href={getWhatsAppUrl(supportMessage)} target="_blank" rel="noopener noreferrer" data-testid="tracking-support" className="focus-visible:amber inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-teal-100/25 bg-teal-100/10 px-3 py-3 text-xs font-bold text-teal-50 transition-colors hover:bg-teal-100/15">
          <MessageCircle size={15} aria-hidden="true" />{t("contactSupport")}
        </a>
        <button type="button" onClick={shareTrackingLink} className="focus-visible:amber inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.045] px-3 py-3 text-xs font-bold text-white/85 transition-colors hover:bg-white/10">
          <Copy size={15} aria-hidden="true" />{t("shareTrackingLink")}
        </button>
        <button type="button" onClick={reorderAvailableItems} className="focus-visible:amber inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-amber-100/25 bg-amber-100/10 px-3 py-3 text-xs font-bold text-amber-50 transition-colors hover:bg-amber-100/15">
          <ShoppingBag size={15} aria-hidden="true" />{t("reorder")}
        </button>
      </div>
      <div aria-live="polite" role="status" className="min-h-5 text-center text-xs text-teal-100/90">{feedback}</div>
      <span className="sr-only">{currency.format(order.mrp_total)}</span>
    </section>
  );
}
