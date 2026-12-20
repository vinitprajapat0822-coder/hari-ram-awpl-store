"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  PackageCheck,
  Search,
  ShieldAlert,
  Truck,
} from "lucide-react";
import type { OrderStatus } from "@/lib/order-workflow";
import type { SellerOrderQueueItem } from "@/lib/seller-order-management";

type PreviewLine = {
  productName: string;
  quantity: number;
};

type DemoOrder = SellerOrderQueueItem & {
  lines: readonly PreviewLine[];
};

const DEMO_ORDERS: readonly DemoOrder[] = [
  {
    opaqueReference: "DEMO-2026-001",
    submittedAt: "2026-12-19T05:00:00.000Z",
    status: "RECEIVED",
    itemCount: 2,
    subtotalPaise: 234500,
    currency: "INR",
    version: 1,
    lines: [
      { productName: "Synthetic wellness product A", quantity: 1 },
      { productName: "Synthetic home-care product B", quantity: 2 },
    ],
  },
  {
    opaqueReference: "DEMO-2026-002",
    submittedAt: "2026-12-19T04:15:00.000Z",
    status: "UNDER_REVIEW",
    itemCount: 1,
    subtotalPaise: 149900,
    currency: "INR",
    version: 2,
    lines: [{ productName: "Synthetic personal-care product C", quantity: 1 }],
  },
  {
    opaqueReference: "DEMO-2026-003",
    submittedAt: "2026-12-18T11:40:00.000Z",
    status: "ACCEPTED",
    itemCount: 2,
    subtotalPaise: 587500,
    currency: "INR",
    version: 3,
    lines: [
      { productName: "Synthetic household product D", quantity: 1 },
      { productName: "Synthetic wellness product E", quantity: 2 },
    ],
  },
  {
    opaqueReference: "DEMO-2026-004",
    submittedAt: "2026-12-18T08:20:00.000Z",
    status: "REJECTED",
    itemCount: 1,
    subtotalPaise: 89900,
    currency: "INR",
    version: 2,
    lines: [{ productName: "Synthetic nutrition product F", quantity: 1 }],
  },
  {
    opaqueReference: "DEMO-2026-005",
    submittedAt: "2026-12-17T09:10:00.000Z",
    status: "DISPATCHED",
    itemCount: 2,
    subtotalPaise: 319800,
    currency: "INR",
    version: 4,
    lines: [
      { productName: "Synthetic home-care product G", quantity: 1 },
      { productName: "Synthetic personal-care product H", quantity: 1 },
    ],
  },
  {
    opaqueReference: "DEMO-2026-006",
    submittedAt: "2026-12-16T06:30:00.000Z",
    status: "DELIVERED",
    itemCount: 1,
    subtotalPaise: 129900,
    currency: "INR",
    version: 5,
    lines: [{ productName: "Synthetic household product I", quantity: 1 }],
  },
  {
    opaqueReference: "DEMO-2026-007",
    submittedAt: "2026-12-15T07:45:00.000Z",
    status: "SUBMITTED",
    itemCount: 1,
    subtotalPaise: 109900,
    currency: "INR",
    version: 1,
    lines: [{ productName: "Synthetic daily-use product J", quantity: 1 }],
  },
];

const STATUS_FILTERS: Array<{ value: "ALL" | OrderStatus; label: string }> = [
  { value: "ALL", label: "All requests" },
  { value: "SUBMITTED", label: "Submitted" },
  { value: "RECEIVED", label: "Received" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "DISPATCHED", label: "Dispatched" },
  { value: "DELIVERED", label: "Delivered" },
];

const STATUS_LABELS: Record<OrderStatus, string> = {
  SUBMITTED: "Submitted",
  RECEIVED: "Received",
  UNDER_REVIEW: "Under review",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
};

const STATUS_STYLES: Record<OrderStatus, string> = {
  SUBMITTED: "border-slate-200/20 bg-slate-200/[0.07] text-slate-100",
  RECEIVED: "border-sky-200/25 bg-sky-200/[0.08] text-sky-100",
  UNDER_REVIEW: "border-amber-200/25 bg-amber-200/[0.08] text-amber-100",
  ACCEPTED: "border-teal-200/25 bg-teal-200/[0.08] text-teal-100",
  REJECTED: "border-rose-200/25 bg-rose-200/[0.08] text-rose-100",
  DISPATCHED: "border-violet-200/25 bg-violet-200/[0.08] text-violet-100",
  DELIVERED: "border-emerald-200/25 bg-emerald-200/[0.08] text-emerald-100",
};

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

function formatAmount(paise: number): string {
  return currencyFormatter.format(paise / 100);
}

function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

export default function SellerWorkspacePreview() {
  const [activeStatus, setActiveStatus] = useState<"ALL" | OrderStatus>("ALL");
  const [search, setSearch] = useState("");
  const [selectedReference, setSelectedReference] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return DEMO_ORDERS.filter((order) => {
      const matchesStatus = activeStatus === "ALL" || order.status === activeStatus;
      const matchesSearch = !normalizedSearch ||
        order.opaqueReference.toLowerCase().includes(normalizedSearch);
      return matchesStatus && matchesSearch;
    });
  }, [activeStatus, search]);

  const selectedOrder = DEMO_ORDERS.find(
    (order) => order.opaqueReference === selectedReference
  ) ?? null;

  const awaitingReview = DEMO_ORDERS.filter(
    (order) =>
      order.status === "SUBMITTED" ||
      order.status === "RECEIVED" ||
      order.status === "UNDER_REVIEW"
  ).length;
  const accepted = DEMO_ORDERS.filter((order) => order.status === "ACCEPTED").length;
  const inFulfilment = DEMO_ORDERS.filter(
    (order) => order.status === "DISPATCHED" || order.status === "DELIVERED"
  ).length;

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-white/75 transition hover:bg-white/[0.05] hover:text-white focus-visible:amber"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to storefront
        </Link>
        <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-amber-200/25 bg-amber-200/[0.07] px-3 text-[10px] font-black uppercase tracking-[0.16em] text-amber-100">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-200" aria-hidden="true" />
          Preview environment
        </span>
      </header>

      <section className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-teal-200/80">
          Seller workspace · Phase 3C
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">
              Order review workspace
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
              A read-only interface prototype for the future seller-reviewed request flow.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/70">
            <ClipboardList size={15} aria-hidden="true" />
            {DEMO_ORDERS.length} sample requests
          </span>
        </div>
      </section>

      <section
        aria-label="Demo data warning"
        className="mb-7 rounded-2xl border border-amber-200/25 bg-amber-200/[0.06] p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert size={20} className="mt-0.5 shrink-0 text-amber-100" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-black tracking-wide text-amber-100">
              DEMO DATA ONLY — NOT A LIVE ORDER SYSTEM
            </h2>
            <p className="mt-1 text-xs leading-6 text-white/75">
              This public preview contains synthetic sample records only. There is no seller
              sign-in, backend connection, customer information or order processing. Do not
              enter real customer data. Seller actions are intentionally unavailable.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Sample request metrics" className="mb-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Sample requests" value={DEMO_ORDERS.length.toString()} icon={<ClipboardList size={17} aria-hidden="true" />} />
        <MetricCard label="Awaiting review" value={awaitingReview.toString()} icon={<CalendarClock size={17} aria-hidden="true" />} />
        <MetricCard label="Accepted" value={accepted.toString()} icon={<CheckCircle2 size={17} aria-hidden="true" />} />
        <MetricCard label="Fulfilment history" value={inFulfilment.toString()} icon={<Truck size={17} aria-hidden="true" />} />
      </section>

      <section aria-label="Sample order request queue" className="glass-card rounded-[24px] p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">Request queue</h2>
            <p className="mt-1 text-xs leading-5 text-white/60">
              References and totals below are fabricated examples for layout testing.
            </p>
          </div>
          <label className="relative block w-full lg:max-w-sm">
            <span className="sr-only">Search synthetic request references</span>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/45" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search demo reference"
              className="min-h-11 w-full rounded-xl border border-white/10 bg-slate-950/35 py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-white/45 focus-visible:amber"
            />
          </label>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-2" aria-label="Filter synthetic requests">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={activeStatus === filter.value}
              onClick={() => setActiveStatus(filter.value)}
              className={`min-h-10 shrink-0 rounded-xl border px-3.5 text-xs font-bold transition focus-visible:amber ${
                activeStatus === filter.value
                  ? "border-teal-200/35 bg-teal-200/[0.11] text-teal-50"
                  : "border-white/10 bg-white/[0.025] text-white/65 hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="mt-3 space-y-3" aria-live="polite" data-testid="seller-demo-order-list">
          {filteredOrders.length === 0 ? (
            <p className="rounded-xl border border-dashed border-white/15 px-4 py-8 text-center text-sm text-white/60">
              No synthetic requests match these filters.
            </p>
          ) : filteredOrders.map((order) => (
            <article
              key={order.opaqueReference}
              data-testid="seller-demo-order"
              className="rounded-2xl border border-white/[0.09] bg-slate-950/25 p-4 transition hover:border-teal-100/20 sm:p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-mono text-sm font-bold text-white">{order.opaqueReference}</h3>
                    <span className={`inline-flex min-h-7 items-center rounded-full border px-2.5 text-[10px] font-bold ${
                      STATUS_STYLES[order.status]
                    }`}>
                      {STATUS_LABELS[order.status]}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/60">
                    <span>{formatDate(order.submittedAt)}</span>
                    <span>{order.itemCount} items</span>
                    <span>Version {order.version}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3 sm:border-0 sm:pt-0">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/45">Sample subtotal</p>
                    <p className="mt-1 text-base font-black text-teal-100">{formatAmount(order.subtotalPaise)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedReference(order.opaqueReference)}
                    aria-label={`View demo request ${order.opaqueReference}`}
                    className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-white/15 px-3 text-xs font-bold text-white/85 transition hover:border-teal-100/30 hover:bg-teal-100/[0.06] focus-visible:amber"
                  >
                    Inspect <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-4 text-[10px] leading-5 text-white/45">
          Showing {filteredOrders.length} of {DEMO_ORDERS.length} fabricated requests. No live queue is queried.
        </p>
      </section>

      {selectedOrder && (
        <section
          aria-label="Selected synthetic request details"
          data-testid="seller-demo-order-detail"
          className="mt-6 glass-card rounded-[24px] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-200/80">
                Synthetic detail preview
              </p>
              <h2 className="mt-1 font-mono text-lg font-black text-white">
                {selectedOrder.opaqueReference}
              </h2>
              <p className="mt-1 text-xs text-white/60">
                {STATUS_LABELS[selectedOrder.status]} · Version {selectedOrder.version}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedReference(null)}
              className="min-h-11 rounded-xl border border-white/15 px-3 text-xs font-bold text-white/75 hover:bg-white/[0.06] focus-visible:amber"
            >
              Close details
            </button>
          </div>

          <div className="mt-4 grid gap-5 md:grid-cols-[1fr_auto]">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white/55">
                Sample line items
              </h3>
              <ul className="mt-3 space-y-2">
                {selectedOrder.lines.map((line) => (
                  <li key={line.productName} className="flex flex-wrap justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-3 text-sm">
                    <span className="text-white/80">{line.productName}</span>
                    <span className="font-semibold text-white">Qty {line.quantity}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-44 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/50">Synthetic subtotal</p>
              <p className="mt-2 text-xl font-black text-teal-100">
                {formatAmount(selectedOrder.subtotalPaise)}
              </p>
              <p className="mt-2 text-[10px] leading-5 text-white/50">
                Example only. No price validation or stock check has occurred.
              </p>
            </div>
          </div>

          <p className="mt-4 flex items-start gap-2 rounded-xl border border-sky-200/15 bg-sky-200/[0.04] p-3 text-xs leading-5 text-sky-50/80">
            <PackageCheck size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            Contact details and delivery address are intentionally absent from this prototype.
            No accept, reject, dispatch or delivery action is available.
          </p>
        </section>
      )}

      <p className="mx-auto mt-7 max-w-3xl text-center text-[10px] leading-5 text-white/45">
        Prototype scope: interface and synthetic interaction only. A trusted backend,
        verified seller authentication, authorised data access and security review are
        required before any real order workflow can exist.
      </p>
    </main>
  );
}

function MetricCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <article className="glass-card rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 text-teal-100/80">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/55">{label}</span>
        {icon}
      </div>
      <p className="mt-3 text-2xl font-black tracking-tight text-white">{value}</p>
    </article>
  );
}
