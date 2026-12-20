"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  PackageCheck,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import {
  evaluateSellerStockReview,
  type SellerStockReviewEvaluation,
  type StockAvailability,
} from "@/lib/seller-stock-review";

type DemoLine = {
  productId: string;
  productName: string;
  requestedQuantity: number;
};

type DemoRequest = {
  reference: string;
  submittedAt: string;
  lines: readonly DemoLine[];
};

const DEMO_REQUESTS: readonly DemoRequest[] = [
  {
    reference: "DEMO-STOCK-001",
    submittedAt: "2026-12-19T05:00:00.000Z",
    lines: [
      {
        productId: "demo-home-care-a",
        productName: "Synthetic home-care product A",
        requestedQuantity: 2,
      },
      {
        productId: "demo-wellness-b",
        productName: "Synthetic wellness product B",
        requestedQuantity: 1,
      },
    ],
  },
  {
    reference: "DEMO-STOCK-002",
    submittedAt: "2026-12-19T06:30:00.000Z",
    lines: [
      {
        productId: "demo-personal-care-c",
        productName: "Synthetic personal-care product C",
        requestedQuantity: 1,
      },
    ],
  },
];

const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

function formatDate(value: string): string {
  return DATE_FORMATTER.format(new Date(value));
}

function getEvaluationMessage(evaluation: SellerStockReviewEvaluation): string {
  switch (evaluation.reason) {
    case "ORDER_NOT_UNDER_REVIEW":
      return "This request is not in the seller review state.";
    case "STOCK_CHECK_INCOMPLETE":
      return "Check availability for every requested line before deciding.";
    case "STOCK_UNAVAILABLE":
      return "At least one requested line is unavailable. The full request must be rejected; partial acceptance is not supported.";
    case "PACK_LABEL_MRP_UNCONFIRMED":
      return "Verify the current sealed pack label and MRP before accepting.";
    case "ALL_ITEMS_AVAILABLE":
      return "All requested quantities are marked available and pack-label/MRP verification is complete.";
  }
}

export default function SellerStockReviewPreview() {
  const [selectedReference, setSelectedReference] = useState(DEMO_REQUESTS[0].reference);
  const [availability, setAvailability] = useState<Record<string, StockAvailability>>({});
  const [packLabelAndMrpVerified, setPackLabelAndMrpVerified] = useState(false);
  const [simulatedDecision, setSimulatedDecision] =
    useState<SellerStockReviewEvaluation | null>(null);

  const selectedRequest = DEMO_REQUESTS.find(
    (request) => request.reference === selectedReference
  ) ?? DEMO_REQUESTS[0];

  const reviewItems = selectedRequest.lines.map((line) => ({
    productId: line.productId,
    requestedQuantity: line.requestedQuantity,
    availability: availability[`${selectedReference}:${line.productId}`] ?? "UNCHECKED",
  }));

  const evaluation = useMemo(
    () => evaluateSellerStockReview({
      currentStatus: "UNDER_REVIEW",
      items: reviewItems,
      packLabelAndMrpVerified,
    }),
    [selectedReference, availability, packLabelAndMrpVerified]
  );

  function updateAvailability(productId: string, next: StockAvailability) {
    setAvailability((current) => ({
      ...current,
      [`${selectedReference}:${productId}`]: next,
    }));
    setSimulatedDecision(null);
  }

  function selectRequest(reference: string) {
    setSelectedReference(reference);
    setPackLabelAndMrpVerified(false);
    setSimulatedDecision(null);
  }

  function simulateDecision() {
    if (evaluation.decision !== "BLOCKED") {
      setSimulatedDecision(evaluation);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/seller-preview/"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-white/75 transition hover:bg-white/[0.05] hover:text-white focus-visible:amber"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to seller preview
        </Link>
        <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-amber-200/25 bg-amber-200/[0.07] px-3 text-[10px] font-black uppercase tracking-[0.16em] text-amber-100">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-200" aria-hidden="true" />
          Simulation only
        </span>
      </header>

      <section className="mb-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-teal-200/80">
          Seller operations · Phase 3L
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
          Stock confirmation &amp; order decision
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-white/70">
          Review each requested quantity, confirm the current pack label and MRP,
          then preview whether the request is eligible for acceptance or must be rejected.
        </p>
      </section>

      <section
        aria-label="Simulation warning"
        className="mb-7 rounded-2xl border border-amber-200/25 bg-amber-200/[0.06] p-4 sm:p-5"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert size={20} className="mt-0.5 shrink-0 text-amber-100" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-black tracking-wide text-amber-100">
              SIMULATED WORKFLOW — NOT A LIVE ORDER OR INVENTORY SYSTEM
            </h2>
            <p className="mt-1 text-xs leading-6 text-white/75">
              This public page uses fabricated requests and local-only selections.
              It has no seller authentication, stock feed, customer data, database,
              payment or delivery connection. Clicking a decision does not accept,
              reject, reserve or update a real order. Never enter real customer data.
            </p>
          </div>
        </div>
      </section>

      <section aria-label="Synthetic request selector" className="glass-card mb-5 rounded-[24px] p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Sample requests</h2>
            <p className="mt-1 text-xs text-white/60">Synthetic records currently in seller review.</p>
          </div>
          <span className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/65">
            {DEMO_REQUESTS.length} demo requests
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {DEMO_REQUESTS.map((request) => (
            <button
              key={request.reference}
              type="button"
              aria-pressed={selectedReference === request.reference}
              onClick={() => selectRequest(request.reference)}
              className={`min-h-16 rounded-xl border p-4 text-left transition focus-visible:amber ${
                selectedReference === request.reference
                  ? "border-teal-200/40 bg-teal-200/[0.09]"
                  : "border-white/10 bg-slate-950/25 hover:bg-white/[0.05]"
              }`}
            >
              <span className="block font-mono text-sm font-bold text-white">{request.reference}</span>
              <span className="mt-1 block text-xs text-white/55">
                {request.lines.length} synthetic product line{request.lines.length === 1 ? "" : "s"} · {formatDate(request.submittedAt)}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section aria-label="Item-by-item stock confirmation" className="glass-card rounded-[24px] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45">Selected request</p>
            <h2 className="mt-1 font-mono text-lg font-black text-white">{selectedRequest.reference}</h2>
          </div>
          <span className="rounded-full border border-amber-200/25 bg-amber-200/[0.07] px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] text-amber-100">
            Under review · demo state
          </span>
        </div>

        <div className="mt-5 space-y-3">
          {selectedRequest.lines.map((line, index) => {
            const value = availability[`${selectedReference}:${line.productId}`] ?? "UNCHECKED";
            return (
              <article
                key={line.productId}
                className="rounded-2xl border border-white/10 bg-slate-950/25 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">
                      Line {index + 1}
                    </p>
                    <h3 className="mt-1 text-sm font-bold text-white">{line.productName}</h3>
                    <p className="mt-1 text-xs text-white/60">
                      Requested quantity: <strong className="text-white">{line.requestedQuantity}</strong>
                    </p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${
                    value === "AVAILABLE"
                      ? "border-teal-200/30 bg-teal-200/[0.08] text-teal-100"
                      : value === "UNAVAILABLE"
                        ? "border-rose-200/30 bg-rose-200/[0.08] text-rose-100"
                        : "border-white/15 bg-white/[0.04] text-white/60"
                  }`}>
                    {value === "UNCHECKED" ? "Not checked" : value === "AVAILABLE" ? "Available" : "Unavailable"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={value === "AVAILABLE"}
                    aria-label={`Mark ${line.productName} available`}
                    onClick={() => updateAvailability(line.productId, "AVAILABLE")}
                    className={`min-h-11 rounded-xl border px-3 text-xs font-bold transition focus-visible:amber ${
                      value === "AVAILABLE"
                        ? "border-teal-200/40 bg-teal-200/[0.12] text-teal-50"
                        : "border-white/10 bg-white/[0.025] text-white/65 hover:bg-white/[0.07]"
                    }`}
                  >
                    <span className="inline-flex items-center justify-center gap-2">
                      <CheckCircle2 size={15} aria-hidden="true" />
                      Available
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={value === "UNAVAILABLE"}
                    aria-label={`Mark ${line.productName} unavailable`}
                    onClick={() => updateAvailability(line.productId, "UNAVAILABLE")}
                    className={`min-h-11 rounded-xl border px-3 text-xs font-bold transition focus-visible:amber ${
                      value === "UNAVAILABLE"
                        ? "border-rose-200/40 bg-rose-200/[0.12] text-rose-50"
                        : "border-white/10 bg-white/[0.025] text-white/65 hover:bg-white/[0.07]"
                    }`}
                  >
                    <span className="inline-flex items-center justify-center gap-2">
                      <XCircle size={15} aria-hidden="true" />
                      Unavailable
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
          <input
            type="checkbox"
            checked={packLabelAndMrpVerified}
            onChange={(event) => {
              setPackLabelAndMrpVerified(event.target.checked);
              setSimulatedDecision(null);
            }}
            className="mt-0.5 h-4 w-4 accent-teal-300"
          />
          <span>
            <span className="block text-sm font-bold text-white">
              Current sealed pack label and MRP verified
            </span>
            <span className="mt-1 block text-xs leading-5 text-white/60">
              This is an explicit review checkpoint. No price is calculated or displayed by this prototype.
            </span>
          </span>
        </label>

        <div className="mt-5 rounded-2xl border border-white/10 bg-slate-950/35 p-4" aria-live="polite" data-testid="stock-review-evaluation">
          <div className="flex items-start gap-3">
            <PackageCheck size={19} className="mt-0.5 shrink-0 text-teal-100" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-white">Review gate</h3>
              <p className="mt-1 text-xs leading-6 text-white/70">{getEvaluationMessage(evaluation)}</p>
              <p className="mt-2 text-[11px] font-semibold text-white/50">
                {evaluation.checkedLines} of {evaluation.totalLines} lines checked · {evaluation.unavailableLines} unavailable
              </p>
            </div>
          </div>

          {simulatedDecision && (
            <div
              role="status"
              data-testid="simulated-stock-decision"
              className="mt-4 rounded-xl border border-teal-200/20 bg-teal-200/[0.06] p-3"
            >
              <p className="text-xs font-black uppercase tracking-[0.14em] text-teal-100">
                Simulation result: {simulatedDecision.nextStatus}
              </p>
              <p className="mt-1 text-xs leading-5 text-white/70">
                Preview only. No real request state, stock quantity or customer record changed.
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={evaluation.decision === "BLOCKED"}
            onClick={simulateDecision}
            className="mt-4 min-h-12 w-full rounded-xl border border-teal-200/30 bg-teal-200/[0.10] px-4 text-sm font-black text-teal-50 transition hover:bg-teal-200/[0.16] disabled:cursor-not-allowed disabled:border-white/10 disabled:bg-white/[0.025] disabled:text-white/35 focus-visible:amber"
          >
            {evaluation.decision === "ACCEPT"
              ? "Simulate eligible acceptance"
              : evaluation.decision === "REJECT"
                ? "Simulate full-request rejection"
                : "Decision blocked — complete checks"}
          </button>
        </div>
      </section>

      <section className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:p-5">
        <h2 className="text-sm font-black text-white">Decision rules in this preview</h2>
        <ul className="mt-2 space-y-2 text-xs leading-5 text-white/65">
          <li>Every requested line must be checked individually.</li>
          <li>Acceptance requires every requested quantity to be available and the current pack label/MRP to be verified.</li>
          <li>If any line is unavailable, the entire request is rejected in the simulation; partial acceptance and silent quantity reduction are not supported.</li>
          <li>Payment, stock reservation, seller identity, real inventory and persistent order status are outside this phase.</li>
        </ul>
      </section>
    </main>
  );
}
