"use client";

import type { OrderRecord } from "@/types/order";
import { useLanguage } from "@/i18n/useLanguage";

type Props = { orders: OrderRecord[] };

function isToday(value: string | null | undefined) {
  if (!value) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toDateString() === new Date().toDateString();
}

export default function DealerStatsStrip({ orders }: Props) {
  const { t, lang } = useLanguage();
  const formatter = new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  });
  const pending = orders.filter((order) => order.status === "pending").length;
  const outForDelivery = orders.filter((order) => order.status === "out_for_delivery").length;
  const deliveredToday = orders.filter((order) =>
    order.status === "delivered" && isToday(order.delivered_at ?? order.updated_at),
  ).length;
  const expectedCod = orders.filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + (Number.isFinite(order.mrp_total) ? order.mrp_total : 0), 0);
  const collectedCod = orders.filter((order) => order.status === "delivered")
    .reduce((sum, order) => sum + (Number.isFinite(order.mrp_total) ? order.mrp_total : 0), 0);

  const metrics = [
    { label: t("dealerPending"), value: String(pending), testId: "dealer-stat-pending" },
    { label: t("dealerOutForDelivery"), value: String(outForDelivery), testId: "dealer-stat-out" },
    { label: t("dealerDeliveredToday"), value: String(deliveredToday), testId: "dealer-stat-delivered" },
    { label: t("dealerExpectedCod"), value: formatter.format(expectedCod), testId: "dealer-stat-expected" },
    { label: t("dealerCollectedCod"), value: formatter.format(collectedCod), testId: "dealer-stat-collected" },
  ];

  return (
    <section data-testid="dealer-stats-strip" aria-label={t("dealerShiftSummary")} className="mb-5 grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {metrics.map((metric) => (
        <div key={metric.testId} data-testid={metric.testId} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.035] p-3">
          <p className="break-words text-[10px] font-semibold leading-4 text-white/60">{metric.label}</p>
          <p className="mt-1 break-words text-lg font-black text-teal-100">{metric.value}</p>
        </div>
      ))}
    </section>
  );
}
