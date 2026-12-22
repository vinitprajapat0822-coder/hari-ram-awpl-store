"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock3, PackageCheck, XCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import GlassCard from "@/components/GlassCard";
import { useLanguage } from "@/i18n/useLanguage";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { OrderRecord, OrderStatus } from "@/types/order";

type DashboardMode = "checking" | "demo" | "live" | "role-required" | "error";
const ACTIVE_STATUSES: OrderStatus[] = ["pending", "confirmed", "packed", "ready_for_pickup", "out_for_delivery"];
const DEMO_STORAGE_KEY = "hari-ram-store-dashboard-demo-v1";

const sampleOrders: OrderRecord[] = [
  {
    id: "demo-order-1",
    order_code: "AWPL-DEMO01",
    customer_id: null,
    customer_name: "Sample Customer",
    customer_phone: "0000000000",
    delivery_address: "DEMO ADDRESS — not a real customer",
    store_id: null,
    store_name: "Demo Store A",
    mrp_total: 540,
    status: "pending",
    language: "en",
    notes: "Fictional dashboard sample.",
    created_at: "2026-12-22T09:00:00.000Z",
    updated_at: "2026-12-22T09:00:00.000Z",
    order_items: [{ product_id: "sample-product", product_name: "Sample Herbal Product", pack_size: "Demo pack", qty: 2, unit_mrp: 270 }],
    order_status_history: [{ status: "pending", note: "Demo request created", changed_by: null, created_at: "2026-12-22T09:00:00.000Z" }],
    mode: "demo",
  },
  {
    id: "demo-order-2",
    order_code: "AWPL-DEMO02",
    customer_id: null,
    customer_name: "Example Buyer",
    customer_phone: "0000000000",
    delivery_address: "SAMPLE LOCATION — no real address",
    store_id: null,
    store_name: "Demo Store B",
    mrp_total: 320,
    status: "pending",
    language: "hi",
    notes: "Fictional dashboard sample.",
    created_at: "2026-12-22T08:30:00.000Z",
    updated_at: "2026-12-22T08:35:00.000Z",
    order_items: [{ product_id: "sample-product-2", product_name: "Demo Daily Care Product", pack_size: "Demo pack", qty: 1, unit_mrp: 320 }],
    order_status_history: [
      { status: "pending", note: "Demo request created", changed_by: null, created_at: "2026-12-22T08:30:00.000Z" },
    ],
    mode: "demo",
  },
];

function readDemoOrders(): OrderRecord[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(DEMO_STORAGE_KEY) ?? "null");
    if (Array.isArray(saved)) return saved as OrderRecord[];
  } catch {
    // Invalid local demo state is replaced by synthetic samples.
  }
  return sampleOrders;
}

function statusTranslationKey(status: OrderStatus) {
  return ({
    pending: "statusPending",
    confirmed: "statusConfirmed",
    packed: "statusPacked",
    ready_for_pickup: "statusReadyForPickup",
    out_for_delivery: "statusOutForDelivery",
    delivered: "statusDelivered",
    cancelled: "statusCancelled",
  } as const)[status];
}

export default function StoreDashboardPage() {
  const { t, lang, formatDate } = useLanguage();
  const [mode, setMode] = useState<DashboardMode>("checking");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [storeName, setStoreName] = useState("");
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const hasSupabaseConfig = Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL
        && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
      );
      if (!hasSupabaseConfig) {
        if (active) { setOrders(readDemoOrders()); setMode("demo"); }
        return;
      }
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: authData, error: authError } = await supabase.auth.getSession();
        if (authError) throw authError;
        const session = authData.session;
        if (!session) {
          if (active) { setOrders(readDemoOrders()); setMode("demo"); }
          return;
        }
        const assignedStoreId = session.user.app_metadata?.store_id;
        if (typeof assignedStoreId !== "string" || !/^[0-9a-f-]{36}$/i.test(assignedStoreId)) {
          if (active) { setOrders([]); setMode("role-required"); }
          return;
        }

        const { data, error: queryError } = await supabase
          .from("orders")
          .select("*, order_items(*), stores!inner(name), order_status_history(*)")
          .eq("store_id", assignedStoreId)
          .in("status", ACTIVE_STATUSES)
          .order("created_at", { ascending: false });
        if (queryError) throw queryError;
        if (!active) return;
        const rows = (data ?? []) as unknown as OrderRecord[];
        setOrders(rows);
        const firstStore = (data?.[0] as { stores?: { name?: string } } | undefined)?.stores;
        setStoreName(firstStore?.name ?? "");
        setMode("live");
      } catch {
        if (active) {
          setOrders([]);
          setMode("error");
          setError(t("storeDashboardError"));
        }
      }
    };
    void load();
    return () => { active = false; };
  }, [t]);

  const transitionOrder = async (order: OrderRecord, nextStatus: OrderStatus) => {
    if (savingId) return;
    setSavingId(order.id);
    setError("");
    if (mode === "demo") {
      const now = new Date().toISOString();
      const updated = orders.map((candidate) => candidate.id === order.id
        ? {
            ...candidate,
            status: nextStatus,
            updated_at: now,
            order_status_history: [
              ...(candidate.order_status_history ?? []),
              { status: nextStatus, note: "Demo status transition; not persisted.", changed_by: null, created_at: now },
            ],
          }
        : candidate);
      setOrders(updated);
      try { window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(updated)); } catch { /* In-memory sample remains usable. */ }
      setSavingId(null);
      return;
    }
    if (mode !== "live") { setSavingId(null); return; }

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: updateError } = await supabase
        .from("orders")
        .update({ status: nextStatus, updated_at: new Date().toISOString() })
        .eq("id", order.id)
        .eq("store_id", order.store_id)
        .select("id")
        .single();
      if (updateError) throw updateError;

      const { data, error: reloadError } = await supabase
        .from("orders")
        .select("*, order_items(*), stores!inner(name), order_status_history(*)")
        .eq("store_id", order.store_id)
        .in("status", ACTIVE_STATUSES)
        .order("created_at", { ascending: false });
      if (reloadError) throw reloadError;
      setOrders((data ?? []) as unknown as OrderRecord[]);
    } catch {
      setError(t("orderActionFailed"));
    } finally {
      setSavingId(null);
    }
  };

  const renderActions = (order: OrderRecord) => (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {order.status === "pending" && (
        <>
          <button type="button" disabled={savingId === order.id} onClick={() => void transitionOrder(order, "confirmed")} className="min-h-11 rounded-xl bg-emerald-300/15 px-3 text-xs font-bold text-emerald-100 hover:bg-emerald-300/25">
            <CheckCircle2 size={14} className="mr-1 inline" aria-hidden="true" />{t("orderAccept")}
          </button>
          <button type="button" disabled={savingId === order.id} onClick={() => void transitionOrder(order, "cancelled")} className="min-h-11 rounded-xl bg-rose-300/10 px-3 text-xs font-bold text-rose-100 hover:bg-rose-300/20">
            <XCircle size={14} className="mr-1 inline" aria-hidden="true" />{t("orderReject")}
          </button>
        </>
      )}
      {order.status === "confirmed" && (
        <button type="button" disabled={savingId === order.id} onClick={() => void transitionOrder(order, "packed")} className="min-h-11 rounded-xl bg-sky-300/10 px-3 text-xs font-bold text-sky-100 hover:bg-sky-300/20">
          <PackageCheck size={14} className="mr-1 inline" aria-hidden="true" />{t("orderMarkPacked")}
        </button>
      )}
      {order.status === "packed" && (
        <button type="button" disabled={savingId === order.id} onClick={() => void transitionOrder(order, "ready_for_pickup")} className="min-h-11 rounded-xl bg-teal-300/10 px-3 text-xs font-bold text-teal-100 hover:bg-teal-300/20">
          <CheckCircle2 size={14} className="mr-1 inline" aria-hidden="true" />{t("orderMarkReady")}
        </button>
      )}
    </div>
  );

  const labelStatus = (status: OrderStatus) => t(statusTranslationKey(status));

  return (
    <main className="min-h-screen pb-28 md:pb-16">
      <Navbar />
      <div className="mx-auto max-w-4xl px-4 pt-7 sm:px-6 sm:pt-10">
        <Link href="/" className="focus-visible:amber mb-5 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-white/85 hover:text-teal-100">
          <ArrowLeft size={15} aria-hidden="true" />{t("continueBrowsing")}
        </Link>
        <div className="mb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-200/85">{t("storeDashboard")}</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">{t("storeDashboardTitle")}</h1>
          <p className="mt-2 text-sm leading-6 text-white/75">{t("storeDashboardDescription")}</p>
          {mode === "live" && storeName && <p className="mt-2 text-xs font-semibold text-teal-100">{storeName}</p>}
        </div>

        {mode === "checking" && <GlassCard className="rounded-[22px] p-5 text-sm text-white/80">{t("storeDashboardLoading")}</GlassCard>}
        {mode === "demo" && (
          <div data-testid="store-dashboard-demo" className="mb-5 rounded-2xl border border-amber-200/25 bg-amber-200/[0.07] p-4 text-xs leading-6 text-amber-50">
            <strong className="block">{t("orderDemoLabel")}</strong>{t("storeDashboardDemoNote")}
          </div>
        )}
        {mode === "role-required" && <GlassCard className="rounded-[22px] p-5 text-sm leading-6 text-white/80">{t("storeDashboardRoleRequired")}</GlassCard>}
        {mode === "error" && <GlassCard role="alert" className="rounded-[22px] p-5 text-sm text-rose-100">{error || t("storeDashboardError")}</GlassCard>}
        {error && mode !== "error" && <p role="alert" className="mb-4 text-xs text-rose-200">{error}</p>}

        {(mode === "demo" || mode === "live") && (
          <section aria-label={t("orders")} className="space-y-3">
            {orders.length === 0 ? (
              <GlassCard className="rounded-[22px] p-7 text-center text-sm text-white/75">{t("noActiveOrders")}</GlassCard>
            ) : orders.map((order) => (
              <GlassCard key={order.id} data-testid="dashboard-order" className="rounded-[22px] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-200/80">{t("orderCode")}</p>
                    <h2 className="mt-1 text-base font-extrabold text-white">{order.order_code}</h2>
                    <p className="mt-1 text-xs text-white/75">{t("orderRequestedAt")}: {formatDate(order.created_at)}</p>
                  </div>
                  <span data-testid="order-status" className="rounded-full border border-teal-100/20 bg-teal-100/[0.08] px-3 py-1.5 text-[11px] font-bold text-teal-50">{labelStatus(order.status)}</span>
                </div>
                <div className="mt-4 grid gap-3 rounded-xl border border-white/[0.08] bg-white/[0.035] p-3 sm:grid-cols-2">
                  <div><p className="text-[10px] text-white/55">{t("orderCustomer")}</p><p className="mt-1 text-sm font-semibold text-white">{order.customer_name}</p><p className="text-xs text-white/75">{order.customer_phone}</p></div>
                  <div><p className="text-[10px] text-white/55">{t("deliveryAddress")}</p><p className="mt-1 text-xs leading-5 text-white/85">{order.delivery_address}</p></div>
                </div>
                <div className="mt-3 space-y-2">
                  {(order.order_items ?? []).map((item, index) => (
                    <div key={item.id ?? item.product_id + index} className="flex justify-between gap-3 text-xs text-white/80">
                      <span>{item.product_name} · {item.pack_size} × {item.qty}</span>
                      <span className="shrink-0">{new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(item.unit_mrp * item.qty)}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-xs text-white/70">{t("totalMrp")}</span>
                  <strong className="text-base text-teal-100">{new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(order.mrp_total)}</strong>
                </div>
                {renderActions(order)}
                {(order.order_status_history ?? []).length > 0 && (
                  <details className="mt-4 border-t border-white/10 pt-3">
                    <summary className="min-h-10 cursor-pointer pt-2 text-xs font-semibold text-white/80">{t("orderHistory")}</summary>
                    <ol className="mt-2 space-y-2">
                      {order.order_status_history.map((entry, index) => <li key={entry.id ?? entry.created_at + index} className="flex items-center gap-2 text-xs text-white/65"><Clock3 size={13} aria-hidden="true" />{labelStatus(entry.status)} · {formatDate(entry.created_at)}</li>)}
                    </ol>
                  </details>
                )}
              </GlassCard>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
