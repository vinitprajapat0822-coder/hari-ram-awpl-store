"use client";

import Link from "next/link";
import { ArrowLeft, MapPin, Store } from "lucide-react";
import Navbar from "@/components/Navbar";
import GlassCard from "@/components/GlassCard";
import DeliveryMapPreview from "@/components/DeliveryMapPreview";
import OrderTrackingTimeline from "@/components/OrderTrackingTimeline";
import OrderSummaryReceipt from "@/components/orders/OrderSummaryReceipt";
import QuickReorderBar from "@/components/orders/QuickReorderBar";
import { useLanguage } from "@/i18n/useLanguage";
import { useOrderTracking } from "@/lib/orders/useOrderTracking";

function getOrderCodeFromLocation(): string | null {
  if (typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("code")?.trim().toUpperCase() ?? "";
  return /^AWPL-[A-Z0-9]{6}$/.test(value) || /^AWPL-DEMO\d{2}$/.test(value) ? value : null;
}

export default function OrdersPage() {
  const { t, lang } = useLanguage();
  const code = getOrderCodeFromLocation();
  const { order, state } = useOrderTracking(code);
  const currency = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  });

  return (
    <main className="min-h-screen overflow-x-clip pb-28 md:pb-16">
      <Navbar />
      <div className="mx-auto w-full max-w-3xl min-w-0 px-4 pt-7 sm:px-6 sm:pt-10">
        <Link href="/cart/" className="focus-visible:amber mb-5 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-white/85 hover:text-teal-100">
          <ArrowLeft size={15} aria-hidden="true" />{t("navCart")}
        </Link>
        <div className="mb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-200/85">{t("orderTracking")}</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">{t("orderTracking")}</h1>
        </div>
        {state === "loading" && <GlassCard className="rounded-[22px] p-5 text-sm text-white/75">{t("loading")}</GlassCard>}
        {state === "missing" && (
          <GlassCard className="rounded-[22px] p-5">
            <p className="text-sm font-semibold text-white">{t("orderNotFound")}</p>
            <p className="mt-2 text-xs leading-5 text-white/65">{t("orderLookupHelp")}</p>
          </GlassCard>
        )}
        {state === "error" && <GlassCard role="alert" className="rounded-[22px] p-5 text-sm text-rose-100">{t("storeDashboardError")}</GlassCard>}

        {state === "ready" && order && (
          <div className="min-w-0 space-y-4">
            <div data-testid="order-cod-payment-method" className="rounded-xl border border-teal-100/20 bg-teal-100/[0.06] p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-100/75">{t("paymentMethod")}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-teal-100/25 bg-teal-100/10 px-2.5 py-1 text-[10px] font-extrabold text-teal-50">{t("paymentCodOnlyLabel")}</span>
                <strong className="text-xs leading-5 text-white">{t("paymentCodDirectSeller")}</strong>
              </div>
            </div>
            <OrderSummaryReceipt order={order} />
            <QuickReorderBar order={order} />
            <OrderTrackingTimeline order={order} />
            <DeliveryMapPreview order={order} />
            <GlassCard className="min-w-0 rounded-[22px] p-5 sm:p-6">
              <h2 className="text-base font-extrabold text-white">{t("orderDetails")}</h2>
              <div className="mt-4 divide-y divide-white/10">
                {order.order_items.map((item, index) => (
                  <div key={item.id ?? item.product_id + index} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <p className="break-words font-bold leading-5 text-white">{item.product_name}</p>
                      <p className="mt-1 break-words text-white/55">{t("packSize")}: {item.pack_size || "—"} · {t("quantity")}: {item.qty}</p>
                      <p className="mt-1 text-white/60">{t("unitMrp")}: {currency.format(item.unit_mrp)}</p>
                    </div>
                    <div className="shrink-0 self-center text-right">
                      <p className="text-[10px] text-white/50">{t("lineTotal")}</p>
                      <p className="mt-1 font-bold text-teal-100">{currency.format(item.unit_mrp * item.qty)}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
                <span className="text-sm font-bold text-white">{t("totalMrp")}</span>
                <strong className="text-lg font-black text-teal-100">{currency.format(order.mrp_total)}</strong>
              </div>
            </GlassCard>
            <GlassCard className="rounded-[22px] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-teal-100"><MapPin size={16} aria-hidden="true" /><h2 className="text-sm font-extrabold text-white">{t("deliveryAddress")}</h2></div>
              <p className="mt-3 break-words text-sm leading-6 text-white/80">{order.delivery_address}</p>
              <div className="mt-5 border-t border-white/10 pt-4">
                <div className="flex items-center gap-2 text-teal-100"><Store size={16} aria-hidden="true" /><h2 className="text-sm font-extrabold text-white">{t("selectedStore")}</h2></div>
                {order.store_id && order.store_name ? (
                  <div className="mt-3">
                    <p className="text-sm font-bold text-white">{order.store_name}</p>
                    {order.store_address && <p className="mt-1 break-words text-xs leading-5 text-white/60">{order.store_address}</p>}
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl border border-amber-100/20 bg-amber-100/[0.06] p-3">
                    <p className="text-xs font-bold text-amber-50">{t("storeNotAssigned")}</p>
                    <p className="mt-1 text-xs leading-5 text-amber-50/75">{t("trackingStorePending")}</p>
                  </div>
                )}
              </div>
            </GlassCard>
            {order.mode === "demo"
              ? <p className="rounded-xl border border-amber-200/25 bg-amber-200/[0.07] p-4 text-xs leading-6 text-amber-50">{t("orderDemoDisclaimer")}</p>
              : <p className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-xs leading-6 text-white/70">{t("orderPersistedDisclaimer")}</p>}
          </div>
        )}
      </div>
    </main>
  );
}
