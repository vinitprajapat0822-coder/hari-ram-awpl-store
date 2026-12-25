"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bike, CheckCircle2, Clock3, MapPin, MessageCircle, PackageCheck, Truck, XCircle } from "lucide-react";
import GlassCard from "@/components/GlassCard";
import { useLanguage } from "@/i18n/useLanguage";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { manualDeliveryProvider, SELF_DELIVERY_NOTE } from "@/lib/delivery/manualProvider";
import type { DeliveryOrderPatch, OrderRecord, OrderStatus } from "@/types/order";
import DealerStatsStrip from "@/components/dealer/DealerStatsStrip";
import OrderQueueFilters, { type QueueFilter } from "@/components/dealer/OrderQueueFilters";
import FrequentRiderPicker, { recordFrequentRider } from "@/components/dealer/FrequentRiderPicker";
import DispatchSlipActions from "@/components/dealer/DispatchSlipActions";
import DashboardModeSwitch, { type DealerDashboardTab } from "@/components/dealer/DashboardModeSwitch";
import EnquiryInboxPanel from "@/components/dealer/EnquiryInboxPanel";
import type { CustomerEnquiry } from "@/types/enquiry";

type DashboardMode = "checking" | "demo" | "live" | "role-required" | "error";
type RiderDraft = { riderName: string; riderPhone: string; vehicleDetails: string };
type CompletionDraft = { deliveryOtp: string; deliveryNote: string };
const DASHBOARD_STATUSES: OrderStatus[] = ["pending", "confirmed", "packed", "ready_for_pickup", "out_for_delivery", "delivered", "cancelled"];
const DEMO_STORAGE_KEY = "hari-ram-store-dashboard-demo-v1";
const TRACKING_STORAGE_KEY = "hari-ram-orders-v1";

const sampleOrders: OrderRecord[] = [
  {
    id: "demo-order-1", order_code: "AWPL-DEMO01", customer_id: null,
    customer_name: "Sample Customer", customer_phone: "0000000000",
    delivery_address: "DEMO ADDRESS — not a real customer", store_id: null,
    store_name: "Demo Store A", mrp_total: 540, status: "pending", language: "en",
    notes: "Fictional dashboard sample.", delivery_provider: "manual",
    created_at: "2026-12-22T09:00:00.000Z", updated_at: "2026-12-22T09:00:00.000Z",
    order_items: [{ product_id: "sample-product", product_name: "Sample Herbal Product", pack_size: "Demo pack", qty: 2, unit_mrp: 270 }],
    order_status_history: [{ status: "pending", note: "Demo request created", changed_by: null, created_at: "2026-12-22T09:00:00.000Z" }],
    mode: "demo",
  },
  {
    id: "demo-order-2", order_code: "AWPL-DEMO02", customer_id: null,
    customer_name: "Example Buyer", customer_phone: "0000000000",
    delivery_address: "SAMPLE LOCATION — no real address", store_id: null,
    store_name: "Demo Store B", mrp_total: 320, status: "pending", language: "hi",
    notes: "Fictional dashboard sample.", delivery_provider: "manual",
    created_at: "2026-12-22T08:30:00.000Z", updated_at: "2026-12-22T08:35:00.000Z",
    order_items: [{ product_id: "sample-product-2", product_name: "Demo Daily Care Product", pack_size: "Demo pack", qty: 1, unit_mrp: 320 }],
    order_status_history: [{ status: "pending", note: "Demo request created", changed_by: null, created_at: "2026-12-22T08:30:00.000Z" }],
    mode: "demo",
  },
];

function readDemoOrders(): OrderRecord[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(DEMO_STORAGE_KEY) ?? "null");
    if (Array.isArray(saved)) return saved as OrderRecord[];
  } catch { /* Replace malformed browser demo state with sample fixtures. */ }
  return sampleOrders;
}

function persistDemoOrders(orders: OrderRecord[]) {
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(orders));
    const stored: unknown = JSON.parse(window.localStorage.getItem(TRACKING_STORAGE_KEY) ?? "[]");
    const existing = Array.isArray(stored) ? stored as OrderRecord[] : [];
    const changedCodes = new Set(orders.map((order) => order.order_code));
    window.localStorage.setItem(TRACKING_STORAGE_KEY, JSON.stringify([
      ...orders, ...existing.filter((order) => !changedCodes.has(order.order_code)),
    ].slice(0, 25)));
  } catch { /* In-memory demo remains usable when browser storage is unavailable. */ }
}

function statusTranslationKey(status: OrderStatus) {
  return ({
    pending: "statusPending", confirmed: "statusConfirmed", packed: "statusPacked",
    ready_for_pickup: "statusReadyForPickup", out_for_delivery: "statusOutForDelivery",
    delivered: "statusDelivered", cancelled: "statusCancelled",
  } as const)[status];
}

function customerWhatsAppUrl(order: OrderRecord, event: "assigned" | "out" | "delivered", locale: "en" | "hi") {
  const digits = order.customer_phone.replace(/\D/g, "");
  const phone = digits.length === 10 ? "91" + digits : digits;
  if (phone.length < 11 || phone.length > 15) return null;
  const rider = order.rider_name ? (locale === "hi" ? `राइडर: ${order.rider_name}` : `Rider: ${order.rider_name}`) : "";
  const riderPhone = order.rider_phone ? (locale === "hi" ? `राइडर का फ़ोन: ${order.rider_phone}` : `Rider phone: ${order.rider_phone}`) : "";
  const vehicle = order.vehicle_details ? (locale === "hi" ? `वाहन: ${order.vehicle_details}` : `Vehicle: ${order.vehicle_details}`) : "";
  const messages = {
    en: {
      assigned: `Hello ${order.customer_name}, a rider has been assigned for order ${order.order_code}. ${rider}. ${riderPhone}. ${vehicle}. This is a manual delivery update from the store.`,
      out: `Hello ${order.customer_name}, order ${order.order_code} is now out for delivery. ${rider}. ${riderPhone}. ${vehicle}. Please coordinate directly with the rider if needed.`,
      delivered: `Hello ${order.customer_name}, order ${order.order_code} has been marked delivered by the store. Contact the store if you need assistance.`,
    },
    hi: {
      assigned: `नमस्ते ${order.customer_name}, ऑर्डर ${order.order_code} के लिए राइडर निर्धारित किया गया है। ${rider}. ${riderPhone}. ${vehicle}. यह स्टोर द्वारा दर्ज मैनुअल डिलीवरी अपडेट है।`,
      out: `नमस्ते ${order.customer_name}, ऑर्डर ${order.order_code} डिलीवरी के लिए रवाना हो गया है। ${rider}. ${riderPhone}. ${vehicle}. आवश्यकता होने पर राइडर से सीधे संपर्क करें।`,
      delivered: `नमस्ते ${order.customer_name}, स्टोर ने ऑर्डर ${order.order_code} को डिलीवर हुआ दर्ज किया है। सहायता के लिए स्टोर से संपर्क करें।`,
    },
  } as const;
  return `https://wa.me/${phone}?text=${encodeURIComponent(messages[locale][event])}`;
}

export default function StoreDashboardPage() {
  const { t, lang, formatDate } = useLanguage();
  const [mode, setMode] = useState<DashboardMode>("checking");
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [enquiries, setEnquiries] = useState<CustomerEnquiry[]>([]);
  const [dashboardTab, setDashboardTab] = useState<DealerDashboardTab>("orders");
  const [storeName, setStoreName] = useState("");
  const [storeId, setStoreId] = useState<string | null>(null);
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("all");
  const [queueSearch, setQueueSearch] = useState("");
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [riderDrafts, setRiderDrafts] = useState<Record<string, RiderDraft>>({});
  const [completionDrafts, setCompletionDrafts] = useState<Record<string, CompletionDraft>>({});

  useEffect(() => {
    let active = true;
    const load = async () => {
      const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL
        && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
      if (!configured) {
        if (active) { setStoreId(null); setOrders(readDemoOrders()); setMode("demo"); }
        return;
      }
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: authData, error: authError } = await supabase.auth.getSession();
        if (authError) throw authError;
        const session = authData.session;
        if (!session) {
          if (active) { setStoreId(null); setOrders(readDemoOrders()); setMode("demo"); }
          return;
        }
        const storeId = session.user.app_metadata?.store_id;
        if (typeof storeId !== "string" || !/^[0-9a-f-]{36}$/i.test(storeId)) {
          if (active) { setStoreId(null); setOrders([]); setMode("role-required"); }
          return;
        }
        const { data, error: queryError } = await supabase.from("orders")
          .select("*, order_items(*), stores!inner(name), order_status_history(*)")
          .eq("store_id", storeId).in("status", DASHBOARD_STATUSES).order("created_at", { ascending: false }).limit(100);
        if (queryError) throw queryError;
        if (!active) return;
        setStoreId(storeId);
        setOrders((data ?? []) as unknown as OrderRecord[]);
        const store = (data?.[0] as { stores?: { name?: string } } | undefined)?.stores;
        setStoreName(store?.name ?? "");
        setMode("live");
      } catch {
        if (active) { setOrders([]); setMode("error"); setError(t("storeDashboardError")); }
      }
    };
    void load();
    return () => { active = false; };
  }, [t]);

  const refreshEnquiries = useCallback(async () => {
    if (mode !== "live" || !storeId) return;
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: queryError } = await supabase.from("enquiries")
        .select("*").order("created_at", { ascending: false }).limit(200);
      if (queryError) throw queryError;
      setEnquiries((data ?? []) as CustomerEnquiry[]);
    } catch {
      setError(t("storeDashboardError"));
    }
  }, [mode, storeId, t]);

  useEffect(() => {
    if (mode !== "live" || !storeId) return;
    queueMicrotask(() => { void refreshEnquiries(); });
    const supabase = getSupabaseBrowserClient();
    const channel = supabase.channel("dealer-enquiries-" + storeId)
      .on("postgres_changes", { event: "*", schema: "public", table: "enquiries" }, () => { void refreshEnquiries(); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [mode, storeId, refreshEnquiries]);

  const saveOrderPatch = async (order: OrderRecord, patch: DeliveryOrderPatch, historyNote?: string) => {
    if (savingId) return;
    setSavingId(order.id);
    setError("");
    const at = patch.updated_at ?? new Date().toISOString();
    const changedStatus = patch.status && patch.status !== order.status ? patch.status : null;

    if (mode === "demo") {
      const updated = orders.map((candidate) => candidate.id !== order.id ? candidate : {
        ...candidate,
        ...patch,
        updated_at: at,
        order_status_history: changedStatus
          ? [...(candidate.order_status_history ?? []), {
              status: changedStatus, note: historyNote ?? "Demo delivery update; not persisted.",
              changed_by: null, created_at: at,
            }]
          : candidate.order_status_history ?? [],
      });
      setOrders(updated);
      persistDemoOrders(updated);
      setSavingId(null);
      return;
    }
    if (mode !== "live" || !order.store_id) {
      setSavingId(null);
      setError(t("orderActionFailed"));
      return;
    }

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: updateError } = await supabase.from("orders")
        .update({ ...patch, updated_at: at })
        .eq("id", order.id).eq("store_id", order.store_id).select("id").single();
      if (updateError) throw updateError;
      setOrders((current) => current.map((candidate) => candidate.id !== order.id ? candidate : {
        ...candidate,
        ...patch,
        updated_at: at,
        order_status_history: changedStatus
          ? [...(candidate.order_status_history ?? []), {
              status: changedStatus, note: historyNote ?? null, changed_by: null, created_at: at,
            }]
          : candidate.order_status_history ?? [],
      }));
    } catch {
      setError(t("orderActionFailed"));
    } finally {
      setSavingId(null);
    }
  };

  const transitionOrder = (order: OrderRecord, status: OrderStatus) =>
    void saveOrderPatch(order, { status, updated_at: new Date().toISOString() }, "Store dashboard status update.");

  const assignRider = (order: OrderRecord) => {
    const draft = riderDrafts[order.id] ?? { riderName: "", riderPhone: "", vehicleDetails: "" };
    if (!draft.riderName.trim() || draft.riderPhone.replace(/\D/g, "").length < 10 || !draft.vehicleDetails.trim()) {
      setError(t("deliveryRiderRequired"));
      return;
    }
    recordFrequentRider(storeId, draft);
    void saveOrderPatch(order, manualDeliveryProvider.assignRider({
      ...draft, assignedAt: new Date().toISOString(),
    }), "Manual rider assigned by store.");
  };

  const markOutForDelivery = (order: OrderRecord) => {
    if (!order.rider_name || !order.rider_phone || !order.vehicle_details || !order.rider_assigned_at) {
      setError(t("deliveryAssignBeforeDispatch"));
      return;
    }
    void saveOrderPatch(order, manualDeliveryProvider.markOutForDelivery(new Date().toISOString()), "Manual delivery dispatched.");
  };

  const markSelfDelivery = (order: OrderRecord) => {
    void saveOrderPatch(order, manualDeliveryProvider.markSelfDelivery(new Date().toISOString()), "Seller self-delivery started.");
  };

  const markDelivered = (order: OrderRecord) => {
    const draft = completionDrafts[order.id] ?? { deliveryOtp: "", deliveryNote: "" };
    const selfDelivery = order.delivery_note?.startsWith(SELF_DELIVERY_NOTE) ?? false;
    const deliveryNote = draft.deliveryNote.trim()
      ? (selfDelivery ? SELF_DELIVERY_NOTE + ": " + draft.deliveryNote.trim() : draft.deliveryNote.trim())
      : (selfDelivery ? SELF_DELIVERY_NOTE : null);
    void saveOrderPatch(order, manualDeliveryProvider.markDelivered({
      deliveredAt: new Date().toISOString(), deliveryOtp: draft.deliveryOtp || null, deliveryNote,
    }), "Manual delivery marked delivered.");
  };

  const updateRiderDraft = (id: string, key: keyof RiderDraft, value: string) => {
    setRiderDrafts((current) => {
      const existing = current[id];
      return {
        ...current,
        [id]: {
          riderName: key === "riderName" ? value : existing?.riderName ?? "",
          riderPhone: key === "riderPhone" ? value : existing?.riderPhone ?? "",
          vehicleDetails: key === "vehicleDetails" ? value : existing?.vehicleDetails ?? "",
        },
      };
    });
  };
  const updateCompletionDraft = (id: string, key: keyof CompletionDraft, value: string) => {
    setCompletionDrafts((current) => {
      const existing = current[id];
      return {
        ...current,
        [id]: {
          deliveryOtp: key === "deliveryOtp" ? value : existing?.deliveryOtp ?? "",
          deliveryNote: key === "deliveryNote" ? value : existing?.deliveryNote ?? "",
        },
      };
    });
  };

  const notificationLinks = (order: OrderRecord, event: "assigned" | "out" | "delivered") => {
    const english = customerWhatsAppUrl(order, event, "en");
    const hindi = customerWhatsAppUrl(order, event, "hi");
    if (!english || !hindi) return null;
    return <div data-testid={`delivery-notifications-${event}`} className="mt-3 flex flex-wrap gap-2">
      <a href={english} target="_blank" rel="noopener noreferrer" className="focus-visible:amber inline-flex min-h-10 items-center gap-2 rounded-lg border border-emerald-100/20 bg-emerald-100/[0.07] px-3 py-2 text-[11px] font-bold text-emerald-50"><MessageCircle size={13} aria-hidden="true" />{t("notifyCustomer")} · EN</a>
      <a href={hindi} target="_blank" rel="noopener noreferrer" className="focus-visible:amber inline-flex min-h-10 items-center gap-2 rounded-lg border border-emerald-100/20 bg-emerald-100/[0.07] px-3 py-2 text-[11px] font-bold text-emerald-50"><MessageCircle size={13} aria-hidden="true" />{t("notifyCustomer")} · HI</a>
    </div>;
  };

  const renderActions = (order: OrderRecord) => (
    <div className="mt-4 space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {order.status === "pending" && <>
          <button type="button" disabled={savingId === order.id} onClick={() => transitionOrder(order, "confirmed")} className="min-h-11 rounded-xl bg-emerald-300/15 px-3 text-xs font-bold text-emerald-100"><CheckCircle2 size={14} className="mr-1 inline" aria-hidden="true" />{t("orderAccept")}</button>
          <button type="button" disabled={savingId === order.id} onClick={() => transitionOrder(order, "cancelled")} className="min-h-11 rounded-xl bg-rose-300/10 px-3 text-xs font-bold text-rose-100"><XCircle size={14} className="mr-1 inline" aria-hidden="true" />{t("orderReject")}</button>
        </>}
        {order.status === "confirmed" && <button type="button" disabled={savingId === order.id} onClick={() => transitionOrder(order, "packed")} className="min-h-11 rounded-xl bg-sky-300/10 px-3 text-xs font-bold text-sky-100"><PackageCheck size={14} className="mr-1 inline" aria-hidden="true" />{t("orderMarkPacked")}</button>}
        {order.status === "packed" && <button type="button" disabled={savingId === order.id} onClick={() => transitionOrder(order, "ready_for_pickup")} className="min-h-11 rounded-xl bg-teal-300/10 px-3 text-xs font-bold text-teal-100"><CheckCircle2 size={14} className="mr-1 inline" aria-hidden="true" />{t("orderMarkReady")}</button>}
      </div>

      {order.status === "ready_for_pickup" && <div className="rounded-xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white"><Bike size={15} aria-hidden="true" />{t("deliveryRiderAssignment")}</h3>
        {!order.rider_assigned_at ? (
          <>
          <FrequentRiderPicker storeId={storeId} onSelect={(rider) => {
            setRiderDrafts((current) => ({ ...current, [order.id]: rider }));
          }} />
          <form data-testid="rider-assignment-form" className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); assignRider(order); }}>
            <label className="grid gap-1 text-xs text-white/75">{t("riderName")}<input name="name" required value={riderDrafts[order.id]?.riderName ?? ""} onChange={(event) => updateRiderDraft(order.id, "riderName", event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white outline-none focus:border-teal-200/60" /></label>
            <label className="grid gap-1 text-xs text-white/75">{t("riderPhone")}<input name="phone" required type="tel" inputMode="tel" value={riderDrafts[order.id]?.riderPhone ?? ""} onChange={(event) => updateRiderDraft(order.id, "riderPhone", event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white outline-none focus:border-teal-200/60" /></label>
            <label className="grid gap-1 text-xs text-white/75 sm:col-span-2">{t("vehicleDetails")}<input name="vehicle_number" required value={riderDrafts[order.id]?.vehicleDetails ?? ""} onChange={(event) => updateRiderDraft(order.id, "vehicleDetails", event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white outline-none focus:border-teal-200/60" /></label>
            <button type="submit" disabled={savingId === order.id} className="min-h-11 rounded-xl bg-teal-200/15 px-4 text-xs font-extrabold text-teal-50 disabled:opacity-50 sm:col-span-2"><Bike size={14} className="mr-1 inline" aria-hidden="true" />{t("assignRider")}</button>
          </form>
          </>
        ) : <div className="mt-3">
          <p className="break-words text-xs text-white/75">{order.rider_name} · {order.rider_phone} · {order.vehicle_details}</p>
          <p className="mt-1 text-[10px] text-white/50">{t("riderAssignedAt")}: {formatDate(order.rider_assigned_at)}</p>
          <button type="button" disabled={savingId === order.id} onClick={() => markOutForDelivery(order)} className="mt-3 min-h-11 rounded-xl bg-sky-300/15 px-4 text-xs font-extrabold text-sky-50 disabled:opacity-50"><Truck size={14} className="mr-1 inline" aria-hidden="true" />{t("markOutForDelivery")}</button>
          {notificationLinks(order, "assigned")}
        </div>}
        <button type="button" data-testid="self-delivery-toggle" disabled={savingId === order.id} onClick={() => markSelfDelivery(order)} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-teal-100/20 bg-teal-100/[0.07] px-4 text-xs font-extrabold text-teal-50 disabled:opacity-50">
          <Truck size={14} aria-hidden="true" />{t("selfDeliveryButton")}
        </button>
      </div>}

      {order.status === "out_for_delivery" && <div className="rounded-xl border border-sky-100/15 bg-sky-100/[0.045] p-3 sm:p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white"><Truck size={15} aria-hidden="true" />{t("deliveryCompletion")}</h3>
        {order.delivery_note?.startsWith(SELF_DELIVERY_NOTE)
          ? <p data-testid="self-delivery-active" className="mt-2 text-xs font-semibold text-teal-100">{t("selfDeliveryActive")}</p>
          : <p className="mt-2 break-words text-xs text-white/70">{order.rider_name} · {order.rider_phone} · {order.vehicle_details}</p>}
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-xs text-white/75">{t("deliveryOtpOptional")}<input value={completionDrafts[order.id]?.deliveryOtp ?? ""} onChange={(event) => updateCompletionDraft(order.id, "deliveryOtp", event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white outline-none focus:border-teal-200/60" /></label>
          <label className="grid gap-1 text-xs text-white/75">{t("deliveryNoteOptional")}<input value={completionDrafts[order.id]?.deliveryNote ?? ""} onChange={(event) => updateCompletionDraft(order.id, "deliveryNote", event.target.value)} className="min-h-11 min-w-0 rounded-lg border border-white/15 bg-black/20 px-3 text-sm text-white outline-none focus:border-teal-200/60" /></label>
        </div>
        <button type="button" disabled={savingId === order.id} onClick={() => markDelivered(order)} className="mt-3 min-h-11 rounded-xl bg-emerald-300/15 px-4 text-xs font-extrabold text-emerald-50 disabled:opacity-50"><CheckCircle2 size={14} className="mr-1 inline" aria-hidden="true" />{t("markDelivered")}</button>
        {notificationLinks(order, "out")}
      </div>}

      {order.status === "delivered" && <div className="rounded-xl border border-emerald-100/15 bg-emerald-100/[0.04] p-3">
        <p className="text-xs font-semibold text-emerald-50">{t("deliveryMarkedDelivered")}</p>
        {order.delivered_at && <p className="mt-1 text-[10px] text-white/50">{formatDate(order.delivered_at)}</p>}
        {order.delivery_note && <p className="mt-2 break-words text-xs text-white/70">{order.delivery_note.startsWith(SELF_DELIVERY_NOTE) ? t("selfDeliveryActive") : order.delivery_note}</p>}
        {notificationLinks(order, "delivered")}
      </div>}
    </div>
  );

  const labelStatus = (status: OrderStatus) => t(statusTranslationKey(status));
  const searchTerm = queueSearch.trim().toLocaleLowerCase("en-IN");
  const searchDigits = searchTerm.replace(/\D/g, "");
  const visibleOrders = orders.filter((order) => {
    if (queueFilter !== "all" && order.status !== queueFilter) return false;
    if (!searchTerm) return true;
    const codeMatch = order.order_code.toLocaleLowerCase("en-IN").includes(searchTerm);
    const phoneDigits = order.customer_phone.replace(/\D/g, "");
    const phoneMatch = searchDigits.length >= 2 && phoneDigits.endsWith(searchDigits);
    return codeMatch || phoneMatch;
  });

  return <main className="min-h-screen overflow-x-clip pb-28 md:pb-16">
    <div className="mx-auto w-full max-w-4xl min-w-0 px-4 pt-7 sm:px-6 sm:pt-10">
      <Link href="/" className="focus-visible:amber mb-5 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-white/85 hover:text-teal-100"><ArrowLeft size={15} aria-hidden="true" />{t("continueBrowsing")}</Link>
      <div className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-200/85">{t("storeDashboard")}</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">{t("storeDashboardTitle")}</h1>
        <p className="mt-2 text-sm leading-6 text-white/75">{t("storeDashboardDescription")}</p>
        {mode === "live" && storeName && <p className="mt-2 text-xs font-semibold text-teal-100">{storeName}</p>}
      </div>
      {mode === "checking" && <GlassCard className="rounded-[22px] p-5 text-sm text-white/80">{t("storeDashboardLoading")}</GlassCard>}
      {mode === "demo" && <div data-testid="store-dashboard-demo" className="mb-5 rounded-2xl border border-amber-200/25 bg-amber-200/[0.07] p-4 text-xs leading-6 text-amber-50"><strong className="block">{t("orderDemoLabel")}</strong>{t("storeDashboardDemoNote")}</div>}
      {mode === "role-required" && <GlassCard className="rounded-[22px] p-5 text-sm leading-6 text-white/80">{t("storeDashboardRoleRequired")}</GlassCard>}
      {mode === "error" && <GlassCard role="alert" className="rounded-[22px] p-5 text-sm text-rose-100">{error || t("storeDashboardError")}</GlassCard>}
      {error && mode !== "error" && <p role="alert" className="mb-4 text-xs text-rose-200">{error}</p>}
      {mode === "live" && <DashboardModeSwitch value={dashboardTab} onChange={setDashboardTab} pendingEnquiries={enquiries.filter((item) => item.status === "new").length} />}
      {(mode === "demo" || mode === "live") && <>
        {dashboardTab === "orders" && <>
        <DealerStatsStrip orders={orders} />
        <OrderQueueFilters filter={queueFilter} query={queueSearch} onFilterChange={setQueueFilter} onQueryChange={setQueueSearch} />
        <section aria-label={t("orders")} className="space-y-3">
        {orders.length === 0 ? <GlassCard className="rounded-[22px] p-7 text-center text-sm text-white/75">{t("noActiveOrders")}</GlassCard> : visibleOrders.length === 0 ? <GlassCard data-testid="queue-no-results" className="rounded-[22px] p-7 text-center text-sm text-white/75">{t("dealerNoOrdersMatch")}</GlassCard> : visibleOrders.map((order) => <GlassCard key={order.id} data-testid="dashboard-order" className="min-w-0 rounded-[22px] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-200/80">{t("orderCode")}</p><h2 className="mt-1 break-all text-base font-extrabold text-white">{order.order_code}</h2><p className="mt-1 text-xs text-white/75">{t("orderRequestedAt")}: {formatDate(order.created_at)}</p></div>
            <span data-testid="order-status" className="rounded-full border border-teal-100/20 bg-teal-100/[0.08] px-3 py-1.5 text-[11px] font-bold text-teal-50">{labelStatus(order.status)}</span>
          </div>
          <div className="mt-4 grid min-w-0 gap-3 rounded-xl border border-white/[0.08] bg-white/[0.035] p-3 sm:grid-cols-2">
            <div className="min-w-0"><p className="text-[10px] text-white/55">{t("orderCustomer")}</p><p className="mt-1 break-words text-sm font-semibold text-white">{order.customer_name}</p><p className="break-all text-xs text-white/75">{order.customer_phone}</p></div>
            <div className="min-w-0"><p className="text-[10px] text-white/55">{t("deliveryAddress")}</p><p className="mt-1 break-words text-xs leading-5 text-white/85">{order.delivery_address}</p>{order.customer_landmark && <p className="mt-1 break-words text-[11px] text-white/70">{t("addressLandmarkLine")}: {order.customer_landmark}</p>}</div>
          </div>
          {order.order_code.startsWith("AWPL-") && typeof order.customer_lat === "number" && Number.isFinite(order.customer_lat) && typeof order.customer_lng === "number" && Number.isFinite(order.customer_lng) && order.customer_lat >= -90 && order.customer_lat <= 90 && order.customer_lng >= -180 && order.customer_lng <= 180 && (
            <a data-testid="order-open-map" href={`https://www.google.com/maps?q=${order.customer_lat},${order.customer_lng}`} target="_blank" rel="noopener noreferrer" className="focus-visible:amber mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-teal-100/20 bg-teal-100/[0.07] px-4 text-xs font-extrabold text-teal-50 transition-colors hover:bg-teal-100/[0.12]">
              <MapPin size={15} aria-hidden="true" />{t("openPinInMaps")}
            </a>
          )}
          <div className="mt-3 space-y-2">{(order.order_items ?? []).map((item, index) => <div key={item.id ?? item.product_id + index} className="flex min-w-0 justify-between gap-3 text-xs text-white/80"><span className="min-w-0 break-words">{item.product_name} · {item.pack_size} × {item.qty}</span><span className="shrink-0">{new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(item.unit_mrp * item.qty)}</span></div>)}</div>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-3"><span className="text-xs text-white/70">{t("totalMrp")}</span><strong className="text-base text-teal-100">{new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(order.mrp_total)}</strong></div>
          <div data-testid="dashboard-cod-payment-method" className="mt-3 rounded-xl border border-teal-100/15 bg-teal-100/[0.05] p-3">
            <p className="text-[10px] font-bold uppercase tracking-wide text-teal-100/70">{t("paymentMethod")}</p>
            <p className="mt-1 text-xs font-semibold leading-5 text-white">{t("paymentCodDirectSeller")}</p>
          </div>
          <DispatchSlipActions order={order} />
          {renderActions(order)}
          {(order.order_status_history ?? []).length > 0 && <details className="mt-4 border-t border-white/10 pt-3">
            <summary className="min-h-10 cursor-pointer pt-2 text-xs font-semibold text-white/80">{t("orderHistory")}</summary>
            <ol className="mt-2 space-y-2">{order.order_status_history.map((entry, index) => <li key={entry.id ?? entry.created_at + index} className="flex items-center gap-2 text-xs text-white/65"><Clock3 size={13} aria-hidden="true" />{labelStatus(entry.status)} · {formatDate(entry.created_at)}</li>)}</ol>
          </details>}
        </GlassCard>)}
        </section>
        </>}
        {mode === "live" && dashboardTab === "enquiries" && (
          <EnquiryInboxPanel enquiries={enquiries} supabase={getSupabaseBrowserClient()} onChanged={() => { void refreshEnquiries(); }} />
        )}
      </>}
    </div>
  </main>;
}
