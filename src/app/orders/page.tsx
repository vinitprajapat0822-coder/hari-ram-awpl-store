"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MessageSquareText, Package } from "lucide-react";
import GlassCard from "@/components/GlassCard";
import OrderTrackingTimeline from "@/components/OrderTrackingTimeline";
import DeliveryMapPreview from "@/components/DeliveryMapPreview";
import OrderSummaryReceipt from "@/components/orders/OrderSummaryReceipt";
import QuickReorderBar from "@/components/orders/QuickReorderBar";
import { useLanguage } from "@/i18n/useLanguage";
import { useOrderTracking } from "@/lib/orders/useOrderTracking";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import type { CustomerEnquiry } from "@/types/enquiry";
import type { OrderRecord } from "@/types/order";

function getOrderCodeFromLocation(): string | null {
  if (typeof window === "undefined") return null;
  const value = new URLSearchParams(window.location.search).get("code")?.trim().toUpperCase() ?? "";
  return /^AWPL-[A-Z0-9]{6}$/.test(value) || /^AWPL-DEMO\d{2}$/.test(value) ? value : null;
}

export default function OrdersPage() {
  const { t, lang, formatDate } = useLanguage();
  const { user } = useAuthGate();
  const [code, setCode] = useState<string | null>(null);
  const { order: trackedOrder, state: trackingState } = useOrderTracking(code);
  const [tab, setTab] = useState<"orders" | "enquiries">("orders");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [enquiries, setEnquiries] = useState<CustomerEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    queueMicrotask(() => {
      setCode(getOrderCodeFromLocation());
      const nextTab = new URLSearchParams(window.location.search).get("tab");
      if (nextTab === "enquiries") setTab("enquiries");
    });
  }, []);

  const refresh = useCallback(async () => {
    if (!user) return;
    try {
      const supabase = getSupabaseBrowserClient();
      const [ordersResult, enquiriesResult] = await Promise.all([
        supabase.from("orders").select("*, order_items(*), order_status_history(*)")
          .eq("customer_id", user.id).order("created_at", { ascending: false }).limit(50),
        supabase.from("enquiries").select("*")
          .eq("customer_id", user.id).order("created_at", { ascending: false }).limit(100),
      ]);
      if (ordersResult.error) throw ordersResult.error;
      if (enquiriesResult.error) throw enquiriesResult.error;
      setOrders((ordersResult.data ?? []) as unknown as OrderRecord[]);
      setEnquiries((enquiriesResult.data ?? []) as CustomerEnquiry[]);
      setLoadError("");
    } catch {
      setLoadError(t("storeDashboardError"));
    } finally {
      setLoading(false);
    }
  }, [user, t]);

  useEffect(() => {
    if (!user) return;
    queueMicrotask(() => { void refresh(); });
    const supabase = getSupabaseBrowserClient();
    const channel = supabase.channel("customer-orders-enquiries-" + user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: "customer_id=eq." + user.id }, () => { void refresh(); })
      .on("postgres_changes", { event: "*", schema: "public", table: "enquiries", filter: "customer_id=eq." + user.id }, () => { void refresh(); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user, refresh]);

  const selectTab = (next: "orders" | "enquiries") => {
    setTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", next);
      url.searchParams.delete("code");
      window.history.replaceState({}, "", url.toString());
    }
  };

  const currency = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2,
  });

  return (
    <main className="min-h-screen overflow-x-clip pb-28 md:pb-16">
      <div className="mx-auto w-full max-w-3xl min-w-0 px-4 pt-7 sm:px-6 sm:pt-10">
        <Link href="/cart/" className="focus-visible:amber mb-5 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-white/85 hover:text-teal-100">
          <ArrowLeft size={15} aria-hidden="true" />{t("navCart")}
        </Link>
        <div className="mb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-200/85">{t("accountTitle")}</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">{t("myOrders")}</h1>
        </div>

        <div role="tablist" aria-label={t("accountTitle")} className="mb-5 grid grid-cols-2 gap-2 rounded-2xl border border-white/12 bg-slate-950/35 p-1.5">
          <button type="button" role="tab" aria-selected={tab === "orders"} data-testid="customer-orders-tab" onClick={() => selectTab("orders")} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 text-[11px] font-extrabold ${tab === "orders" ? "bg-white/15 text-white" : "text-white/60"}`}>
            <Package size={14} />{t("myOrdersLabel")}
          </button>
          <button type="button" role="tab" aria-selected={tab === "enquiries"} data-testid="customer-enquiries-tab" onClick={() => selectTab("enquiries")} className={`flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 text-[11px] font-extrabold ${tab === "enquiries" ? "bg-white/15 text-white" : "text-white/60"}`}>
            <MessageSquareText size={14} />{t("myEnquiriesLabel")}
            {enquiries.filter((entry) => entry.status === "replied").length > 0 && <span className="rounded-full bg-fuchsia-200 px-1.5 py-0.5 text-[9px] font-black text-slate-950">{enquiries.filter((entry) => entry.status === "replied").length}</span>}
          </button>
        </div>

        {loadError && <p role="alert" className="mb-4 rounded-xl border border-rose-100/20 bg-rose-100/[0.05] p-3 text-xs text-rose-100">{loadError}</p>}
        {loading && <GlassCard className="rounded-[22px] p-5 text-sm text-white/75">{t("loading")}</GlassCard>}

        {!loading && tab === "orders" && (
          <section data-testid="customer-orders-list" className="space-y-4">
            {code && (
              <>
                {trackingState === "loading" && <GlassCard className="rounded-[22px] p-5 text-sm text-white/75">{t("loading")}</GlassCard>}
                {trackingState === "missing" && <GlassCard className="rounded-[22px] p-5"><p className="text-sm font-semibold text-white">{t("orderNotFound")}</p><p className="mt-2 text-xs leading-5 text-white/65">{t("orderLookupHelp")}</p></GlassCard>}
                {trackingState === "error" && <GlassCard role="alert" className="rounded-[22px] p-5 text-sm text-rose-100">{t("storeDashboardError")}</GlassCard>}
                {trackingState === "ready" && trackedOrder && (
                  <div className="space-y-4">
                    <div data-testid="order-cod-payment-method" className="rounded-xl border border-teal-100/20 bg-teal-100/[0.06] p-4">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-100/75">{t("paymentMethod")}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-teal-100/25 bg-teal-100/10 px-2.5 py-1 text-[10px] font-extrabold text-teal-50">{t("paymentCodOnlyLabel")}</span>
                        <strong className="text-xs leading-5 text-white">{t("paymentCodDirectSeller")}</strong>
                      </div>
                    </div>
                    <OrderSummaryReceipt order={trackedOrder} />
                    <QuickReorderBar order={trackedOrder} />
                    <OrderTrackingTimeline order={trackedOrder} />
                    <DeliveryMapPreview order={trackedOrder} />
                    <GlassCard className="min-w-0 rounded-[22px] p-5">
                      <h2 className="text-base font-extrabold text-white">{t("orderDetails")}</h2>
                      {trackedOrder.order_items.map((item, index) => <div key={item.id ?? item.product_id + index} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-white/10 py-3 text-xs"><div className="min-w-0"><p className="break-words font-bold text-white">{item.product_name}</p><p className="mt-1 text-white/55">{t("packSize")}: {item.pack_size || "—"} · {t("quantity")}: {item.qty}</p><p className="mt-1 text-white/60">{t("unitMrp")}: {currency.format(item.unit_mrp)}</p></div><div className="flex shrink-0 flex-col items-end justify-center">{item.unit_offer_price != null ? <><del className="text-[10px] text-white/55">{currency.format(item.unit_mrp * item.qty)}</del><strong className="text-teal-100">{currency.format(item.unit_offer_price * item.qty)}</strong></> : <strong className="text-teal-100">{currency.format(item.unit_mrp * item.qty)}</strong>}</div></div>)}
                      <div className="mt-3 flex items-center justify-between gap-3"><span className="text-sm font-bold text-white">{t("totalMrp")}</span><div className="flex flex-col items-end">{trackedOrder.offer_total != null && <del className="text-[11px] text-white/55">{currency.format(trackedOrder.mrp_total)}</del>}<strong className="text-lg font-black text-teal-100">{currency.format(trackedOrder.offer_total ?? trackedOrder.mrp_total)}</strong></div></div>
                    </GlassCard>
                    <GlassCard className="rounded-[22px] p-5"><h2 className="text-sm font-extrabold text-white">{t("deliveryAddress")}</h2><p className="mt-3 break-words text-sm leading-6 text-white/80">{trackedOrder.delivery_address}</p></GlassCard>
                    {trackedOrder.mode === "demo" ? <p className="rounded-xl border border-amber-200/25 bg-amber-200/[0.07] p-4 text-xs leading-6 text-amber-50">{t("orderDemoDisclaimer")}</p> : <p className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-xs leading-6 text-white/70">{t("orderPersistedDisclaimer")}</p>}
                  </div>
                )}
              </>
            )}
            {orders.length === 0 ? <GlassCard className="rounded-[22px] p-7 text-center"><p className="text-sm font-bold text-white">{t("noOrders")}</p></GlassCard> : orders.map((item) => (
              <GlassCard key={item.id} data-testid="customer-order-card" className="rounded-[22px] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="text-[10px] font-bold uppercase tracking-wide text-cyan-100/75">{t("orderCode")}</p><h2 className="mt-1 text-base font-black text-white">{item.order_code}</h2><p className="mt-1 text-[10px] text-white/55">{formatDate(item.created_at)}</p></div>
                  <span className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[10px] font-bold text-white/80">{item.status.replaceAll("_", " ")}</span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3"><span className="text-xs text-white/65">{t("totalMrp")}</span><div className="flex flex-col items-end">{item.offer_total != null && <del className="text-[10px] text-white/55">{currency.format(item.mrp_total)}</del>}<strong className="text-sm text-teal-100">{currency.format(item.offer_total ?? item.mrp_total)}</strong></div></div>
                <a href={"/orders/?code=" + encodeURIComponent(item.order_code)} className="mt-3 inline-flex min-h-10 items-center rounded-lg border border-cyan-100/20 px-3 text-[10px] font-extrabold text-cyan-50">{t("orderTracking")}</a>
              </GlassCard>
            ))}
          </section>
        )}

        {!loading && tab === "enquiries" && (
          <section data-testid="customer-enquiries-list" className="space-y-3">
            {enquiries.length === 0 && <GlassCard className="rounded-[22px] p-7 text-center"><p className="text-sm font-bold text-white">{t("noEnquiries")}</p></GlassCard>}
            {enquiries.map((item) => (
              <GlassCard key={item.id} data-testid="customer-enquiry-card" className="rounded-[22px] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div><p className="text-[10px] font-black tracking-wide text-fuchsia-100">{item.enquiry_code}</p><h2 className="mt-1 text-sm font-extrabold text-white">{item.topic}</h2><p className="mt-1 text-[10px] text-white/55">{formatDate(item.created_at)}</p></div>
                  <span className="rounded-full border border-fuchsia-100/15 bg-fuchsia-100/[0.06] px-2.5 py-1 text-[10px] font-bold text-fuchsia-50">{t(item.status === "new" ? "enquiryNew" : item.status === "replied" ? "enquiryReplied" : item.status === "closed" ? "enquiryClosed" : "enquiryConverted")}</span>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-6 text-white/70">{item.message}</p>
              </GlassCard>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
