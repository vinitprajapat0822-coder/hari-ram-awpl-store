"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock3,
  FileClock,
  ShieldAlert,
} from "lucide-react";
import type { OrderStatus } from "@/lib/order-workflow";

type DemoStatusEvent = {
  status: OrderStatus;
  occurredAt: string;
};

type DemoTrackingRecord = {
  reference: string;
  status: OrderStatus;
  items: readonly string[];
  history: readonly DemoStatusEvent[];
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  SUBMITTED: "Submitted",
  RECEIVED: "Received",
  UNDER_REVIEW: "Under review",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
};

const STATUS_DESCRIPTIONS: Record<OrderStatus, string> = {
  SUBMITTED: "The request was submitted in this synthetic example. Seller acceptance has not occurred.",
  RECEIVED: "The request was recorded. Received does not mean accepted; seller review is still required.",
  UNDER_REVIEW: "The seller is reviewing this synthetic request. It has not been accepted yet.",
  ACCEPTED: "The seller explicitly accepted this sample request after review.",
  REJECTED: "The seller declined this synthetic request. No further fulfilment step is shown.",
  DISPATCHED: "This sample request has a dispatch event recorded. No live shipment or carrier data is connected.",
  DELIVERED: "This sample request has a delivery event recorded. This is not proof of a real delivery.",
};

const STATUS_STYLES: Record<OrderStatus, string> = {
  SUBMITTED: "border-slate-200/25 bg-slate-200/[0.07] text-slate-100",
  RECEIVED: "border-sky-200/25 bg-sky-200/[0.08] text-sky-100",
  UNDER_REVIEW: "border-amber-200/25 bg-amber-200/[0.08] text-amber-100",
  ACCEPTED: "border-teal-200/25 bg-teal-200/[0.08] text-teal-100",
  REJECTED: "border-rose-200/25 bg-rose-200/[0.08] text-rose-100",
  DISPATCHED: "border-violet-200/25 bg-violet-200/[0.08] text-violet-100",
  DELIVERED: "border-emerald-200/25 bg-emerald-200/[0.08] text-emerald-100",
};

const DEMO_RECORDS: readonly DemoTrackingRecord[] = [
  {
    reference: "DEMO-TRACK-001",
    status: "SUBMITTED",
    items: ["Synthetic daily-use item A"],
    history: [{ status: "SUBMITTED", occurredAt: "2026-12-19T03:20:00.000Z" }],
  },
  {
    reference: "DEMO-TRACK-002",
    status: "RECEIVED",
    items: ["Synthetic home-care item B", "Synthetic personal-care item C"],
    history: [
      { status: "SUBMITTED", occurredAt: "2026-12-18T04:10:00.000Z" },
      { status: "RECEIVED", occurredAt: "2026-12-18T04:11:00.000Z" },
    ],
  },
  {
    reference: "DEMO-TRACK-003",
    status: "UNDER_REVIEW",
    items: ["Synthetic catalogue item D"],
    history: [
      { status: "SUBMITTED", occurredAt: "2026-12-17T08:10:00.000Z" },
      { status: "RECEIVED", occurredAt: "2026-12-17T08:11:00.000Z" },
      { status: "UNDER_REVIEW", occurredAt: "2026-12-17T09:00:00.000Z" },
    ],
  },
  {
    reference: "DEMO-TRACK-004",
    status: "ACCEPTED",
    items: ["Synthetic catalogue item E", "Synthetic catalogue item F"],
    history: [
      { status: "SUBMITTED", occurredAt: "2026-12-16T05:10:00.000Z" },
      { status: "RECEIVED", occurredAt: "2026-12-16T05:11:00.000Z" },
      { status: "UNDER_REVIEW", occurredAt: "2026-12-16T06:00:00.000Z" },
      { status: "ACCEPTED", occurredAt: "2026-12-16T07:30:00.000Z" },
    ],
  },
  {
    reference: "DEMO-TRACK-005",
    status: "REJECTED",
    items: ["Synthetic catalogue item G"],
    history: [
      { status: "SUBMITTED", occurredAt: "2026-12-15T05:10:00.000Z" },
      { status: "RECEIVED", occurredAt: "2026-12-15T05:11:00.000Z" },
      { status: "UNDER_REVIEW", occurredAt: "2026-12-15T06:00:00.000Z" },
      { status: "REJECTED", occurredAt: "2026-12-15T07:00:00.000Z" },
    ],
  },
  {
    reference: "DEMO-TRACK-006",
    status: "DISPATCHED",
    items: ["Synthetic household item H"],
    history: [
      { status: "SUBMITTED", occurredAt: "2026-12-13T05:10:00.000Z" },
      { status: "RECEIVED", occurredAt: "2026-12-13T05:11:00.000Z" },
      { status: "UNDER_REVIEW", occurredAt: "2026-12-13T06:00:00.000Z" },
      { status: "ACCEPTED", occurredAt: "2026-12-13T07:00:00.000Z" },
      { status: "DISPATCHED", occurredAt: "2026-12-18T04:00:00.000Z" },
    ],
  },
  {
    reference: "DEMO-TRACK-007",
    status: "DELIVERED",
    items: ["Synthetic household item I", "Synthetic daily-use item J"],
    history: [
      { status: "SUBMITTED", occurredAt: "2026-12-10T05:10:00.000Z" },
      { status: "RECEIVED", occurredAt: "2026-12-10T05:11:00.000Z" },
      { status: "UNDER_REVIEW", occurredAt: "2026-12-10T06:00:00.000Z" },
      { status: "ACCEPTED", occurredAt: "2026-12-10T07:00:00.000Z" },
      { status: "DISPATCHED", occurredAt: "2026-12-12T04:00:00.000Z" },
      { status: "DELIVERED", occurredAt: "2026-12-13T08:30:00.000Z" },
    ],
  },
];

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
  timeZoneName: "short",
});

function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

export default function CustomerStatusPreview() {
  const [selectedReference, setSelectedReference] = useState(DEMO_RECORDS[1].reference);
  const selectedRecord = useMemo(
    () => DEMO_RECORDS.find((record) => record.reference === selectedReference) ?? DEMO_RECORDS[1],
    [selectedReference]
  );

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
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
          Customer status preview · Phase 3D
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
          Request status timeline
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/70">
          A read-only example of how a future customer request history could be presented.
        </p>
      </section>

      <section
        aria-label="Demo data warning"
        className="mb-6 rounded-2xl border border-amber-200/25 bg-amber-200/[0.06] p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert size={20} className="mt-0.5 shrink-0 text-amber-100" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-black tracking-wide text-amber-100">
              DEMO DATA ONLY — NO LIVE TRACKING
            </h2>
            <p className="mt-1 text-xs leading-6 text-white/75">
              This public preview uses fabricated references and timestamps only. It has no
              sign-in, backend, database or shipment connection. Do not enter real order
              references or personal information here.
            </p>
          </div>
        </div>
      </section>

      <section className="glass-card rounded-[24px] p-4 sm:p-6">
        <label htmlFor="demo-tracking-reference" className="block text-xs font-bold text-white/80">
          Choose a synthetic tracking example
        </label>
        <select
          id="demo-tracking-reference"
          value={selectedReference}
          onChange={(event) => setSelectedReference(event.target.value)}
          className="mt-2 min-h-12 w-full rounded-xl border border-white/10 bg-slate-950/45 px-3.5 py-3 text-sm font-semibold text-white focus-visible:amber sm:max-w-md"
        >
          {DEMO_RECORDS.map((record) => (
            <option key={record.reference} value={record.reference}>
              {record.reference} · {STATUS_LABELS[record.status]}
            </option>
          ))}
        </select>

        <div className="mt-6 flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/50">
              Synthetic request reference
            </p>
            <h2 className="mt-1 font-mono text-lg font-black text-white sm:text-xl" data-testid="demo-tracking-reference">
              {selectedRecord.reference}
            </h2>
            <p className="mt-2 text-xs text-white/55">
              {selectedRecord.items.length} sample {selectedRecord.items.length === 1 ? "item" : "items"}
            </p>
          </div>
          <span
            data-testid="demo-current-status"
            className={`inline-flex min-h-8 items-center rounded-full border px-3 text-xs font-bold ${STATUS_STYLES[selectedRecord.status]}`}
          >
            {STATUS_LABELS[selectedRecord.status]}
          </span>
        </div>

        <section className="mt-5" aria-label="Current status explanation">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-teal-200/80">
            What this sample status means
          </p>
          <p className="mt-2 rounded-xl border border-white/[0.08] bg-white/[0.025] p-4 text-sm leading-6 text-white/80" data-testid="demo-status-explanation">
            {STATUS_DESCRIPTIONS[selectedRecord.status]}
          </p>
          {(selectedRecord.status === "SUBMITTED" || selectedRecord.status === "RECEIVED" || selectedRecord.status === "UNDER_REVIEW") && (
            <p className="mt-3 text-xs font-semibold leading-5 text-amber-100/90" data-testid="not-accepted-note">
              Request recorded is not the same as seller acceptance. Do not treat this stage as a confirmed order.
            </p>
          )}
        </section>

        <section className="mt-7" aria-label="Synthetic status history">
          <div className="mb-4 flex items-center gap-2">
            <FileClock size={17} className="text-teal-100" aria-hidden="true" />
            <h3 className="text-sm font-bold text-white">Status history</h3>
          </div>
          <ol className="space-y-0" data-testid="demo-status-history">
            {selectedRecord.history.map((event, index) => {
              const isLast = index === selectedRecord.history.length - 1;
              return (
                <li key={event.status} className="relative flex gap-3 pb-5 last:pb-0">
                  <span className="relative flex w-5 shrink-0 justify-center">
                    {isLast ? (
                      <CheckCircle2 size={18} className="relative z-10 text-teal-200" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 size={18} className="relative z-10 text-teal-200/65" aria-hidden="true" />
                    )}
                    {!isLast && <span className="absolute bottom-[-2px] top-4 w-px bg-teal-100/20" aria-hidden="true" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <p className="text-sm font-bold text-white">{STATUS_LABELS[event.status]}</p>
                      <time className="text-[10px] text-white/50" dateTime={event.occurredAt}>
                        {formatDate(event.occurredAt)}
                      </time>
                    </div>
                    {isLast && (
                      <p className="mt-1 text-xs font-semibold text-teal-100/80">
                        Current sample status
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="mt-7 border-t border-white/10 pt-5" aria-label="Synthetic sample items">
          <h3 className="text-xs font-bold uppercase tracking-[0.13em] text-white/55">
            Sample items
          </h3>
          <ul className="mt-3 space-y-2">
            {selectedRecord.items.map((item) => (
              <li key={item} className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-3 text-sm text-white/80">
                <Circle size={7} className="shrink-0 fill-teal-200 text-teal-200" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </section>

      <p className="mx-auto mt-6 flex max-w-3xl items-start justify-center gap-2 text-center text-[10px] leading-5 text-white/45">
        <Clock3 size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
        Timestamps are invented test values displayed in India Standard Time. No live delivery estimate, location, carrier or customer data is available.
      </p>
    </main>
  );
}
