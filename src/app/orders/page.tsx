"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";
import Navbar from "@/components/Navbar";
import GlassCard from "@/components/GlassCard";
import { useLanguage } from "@/i18n/useLanguage";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { getDemoOrderByCode } from "@/lib/orders/service";
import type { OrderRecord, OrderStatus } from "@/types/order";

type LoadState = "loading" | "ready" | "missing" | "error";

function statusTranslationKey(status: OrderStatus) {
  return ({
    pending: "statusPending", confirmed: "statusConfirmed", packed: "statusPacked",
    ready_for_pickup: "statusReadyForPickup", out_for_delivery: "statusOutForDelivery",
    delivered: "statusDelivered", cancelled: "statusCancelled",
  } as const)[status];
}

export default function OrdersPage() {
  const { t, lang, formatDate } = useLanguage();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  useEffect(() => {
    let active = true;
    const load = async () => {
      const code = new URLSearchParams(window.location.search).get("code")?.trim().toUpperCase();
      if (!code || (!/^AWPL-[A-Z0-9]{6}$/.test(code) && !/^AWPL-DEMO\d{2}$/.test(code))) {
        if (active) setState("missing");
        return;
      }
      const localDemo = getDemoOrderByCode(code);
      if (localDemo) {
        if (active) { setOrder(localDemo); setState("ready"); }
        return;
      }

      const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL
        && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
      if (!configured) { if (active) setState("missing"); return; }

      try {
        const supabase = getSupabaseBrowserClient();
        const { data: authData, error: authError } = await supabase.auth.getSession();
        if (authError) throw authError;
        if (!authData.session) { if (active) setState("missing"); return; }
        const { data, error } = await supabase.from("orders")
          .select("*, order_items(*), stores(name, address), order_status_history(*)")
          .eq("order_code", code).maybeSingle();
        if (error) throw error;
        if (active && data) {
          const row = data as unknown as OrderRecord;
          const storeRelation = (data as unknown as { stores?: { name?: string } | null }).stores;
          setOrder({ ...row, store_name: storeRelation?.name ?? null, mode: "persisted" });
          setState("ready");
        } else if (active) setState("missing");
      } catch {
        if (active) setState("error");
      }
    };
    void load();
    return () => { active = false; };
  }, []);

  const statusName = (status: OrderStatus) => t(statusTranslationKey(status));
  const history = [...(order?.order_status_history ?? [])].sort(
    (left, right) => new Date(left.created_at).getTime() - new Date(right.created_at).getTime(),
  );

  return (
    <main className="min-h-screen pb-28 md:pb-16">
      <Navbar />
      <div className="mx-auto max-w-3xl px-4 pt-7 sm:px-6 sm:pt-10">
        <Link href="/cart/" className="focus-visible:amber mb-5 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-white/85 hover:text-teal-100"><ArrowLeft size={15} aria-hidden="true" />{t("navCart")}</Link>
        <div className="mb-6"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-200/85">{t("orderTracking")}</p><h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">{t("orderTracking")}</h1></div>
        {state === "loading" && <GlassCard className="rounded-[22px] p-5 text-sm text-white/75">{t("loading")}</GlassCard>}
        {state === "missing" && <GlassCard className="rounded-[22px] p-5"><p className="text-sm font-semibold text-white">{t("orderNotFound")}</p><p className="mt-2 text-xs text-white/65">{t("orderLookupHelp")}</p></GlassCard>}
        {state === "error" && <GlassCard role="alert" className="rounded-[22px] p-5 text-sm text-rose-100">{t("storeDashboardError")}</GlassCard>}
        {state === "ready" && order && (
          <div className="space-y-4">
            <GlassCard className="rounded-[22px] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.15em] text-teal-200/80">{t("orderCode")}</p><h2 className="mt-1 text-xl font-black text-white">{order.order_code}</h2></div><span className="rounded-full border border-teal-100/20 bg-teal-100/10 px-3 py-1.5 text-xs font-bold text-teal-50">{statusName(order.status)}</span></div>
              <p className="mt-3 text-xs text-white/65">{t("orderRequestedAt")}: {formatDate(order.created_at)}</p>
              <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
                <div><p className="text-[10px] text-white/55">{t("orderCustomer")}</p><p className="mt-1 text-sm text-white">{order.customer_name}</p></div>
                <div><p className="text-[10px] text-white/55">{t("selectedStore")}</p><p className="mt-1 text-sm text-white">{order.store_name ?? t("storeNotAssigned")}</p></div>
                <div className="sm:col-span-2"><p className="text-[10px] text-white/55">{t("deliveryAddress")}</p><p className="mt-1 text-sm leading-6 text-white/85">{order.delivery_address}</p></div>
              </div>
              <div className="mt-4 space-y-2 border-t border-white/10 pt-4"><p className="text-xs font-bold text-white">{t("orderItems")}</p>
                {order.order_items.map((item, index) => <div key={item.id ?? item.product_id + index} className="flex justify-between gap-3 text-xs text-white/80"><span>{item.product_name} · {item.pack_size} × {item.qty}</span><span className="shrink-0">{new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(item.unit_mrp * item.qty)}</span></div>)}
                <div className="flex justify-between border-t border-white/10 pt-3 text-sm"><span className="font-semibold text-white">{t("totalMrp")}</span><strong className="text-teal-100">{new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(order.mrp_total)}</strong></div>
              </div>
            </GlassCard>
            <GlassCard className="rounded-[22px] p-5 sm:p-6"><h2 className="text-base font-extrabold text-white">{t("orderStatusTimeline")}</h2><ol className="mt-4 space-y-4">
              {history.map((entry, index) => <li key={entry.id ?? entry.created_at + index} className="flex gap-3"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-teal-100/20 bg-teal-100/10 text-teal-100"><CheckCircle2 size={15} aria-hidden="true" /></span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-white">{statusName(entry.status)}</p>{entry.note && <p className="mt-0.5 text-xs text-white/65">{entry.note}</p>}<p className="mt-1 text-[10px] text-white/50">{formatDate(entry.created_at)}</p></div></li>)}
              {order.status !== "delivered" && order.status !== "cancelled" && <li className="flex gap-3"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/15 text-white/45"><Circle size={13} aria-hidden="true" /></span><p className="pt-1 text-xs text-white/55">{t("orderStatus")}: {statusName(order.status)}</p></li>}
            </ol></GlassCard>
            {order.mode === "demo" ? <p className="rounded-xl border border-amber-200/25 bg-amber-200/[0.07] p-4 text-xs leading-6 text-amber-50">{t("orderDemoDisclaimer")}</p> : <p className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-xs leading-6 text-white/70">{t("orderPersistedDisclaimer")}</p>}
          </div>
        )}
      </div>
    </main>
  );
}
