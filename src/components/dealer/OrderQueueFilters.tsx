"use client";

import type { OrderStatus } from "@/types/order";
import { useLanguage } from "@/i18n/useLanguage";

export type QueueFilter = "all" | OrderStatus;
type Props = {
  filter: QueueFilter;
  query: string;
  onFilterChange: (filter: QueueFilter) => void;
  onQueryChange: (query: string) => void;
};

const FILTERS: Array<{ value: QueueFilter; key: string }> = [
  { value: "all", key: "dealerFilterAll" },
  { value: "pending", key: "statusPending" },
  { value: "confirmed", key: "statusConfirmed" },
  { value: "packed", key: "statusPacked" },
  { value: "ready_for_pickup", key: "statusReadyForPickup" },
  { value: "out_for_delivery", key: "statusOutForDelivery" },
  { value: "delivered", key: "statusDelivered" },
  { value: "cancelled", key: "statusCancelled" },
];

export default function OrderQueueFilters({ filter, query, onFilterChange, onQueryChange }: Props) {
  const { t } = useLanguage();
  return (
    <section data-testid="order-queue-filters" className="mb-4 min-w-0 space-y-3">
      <div className="flex min-w-0 gap-2 overflow-x-auto pb-1" role="group" aria-label={t("dealerQueueFilters")}>
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            data-testid={`queue-filter-${item.value}`}
            aria-pressed={filter === item.value}
            onClick={() => onFilterChange(item.value)}
            className={`min-h-10 shrink-0 whitespace-nowrap rounded-full border px-3 text-[11px] font-bold focus-visible:amber ${filter === item.value
              ? "border-teal-100/35 bg-teal-100/15 text-teal-50"
              : "border-white/10 bg-white/[0.035] text-white/70"}`}
          >
            {t(item.key as never)}
          </button>
        ))}
      </div>
      <label className="block">
        <span className="sr-only">{t("dealerSearchLabel")}</span>
        <input
          data-testid="order-queue-search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t("dealerSearchPlaceholder")}
          className="min-h-11 w-full min-w-0 rounded-xl border border-white/15 bg-white/[0.045] px-3 text-sm text-white placeholder:text-white/45 outline-none focus:border-teal-100/50"
        />
      </label>
    </section>
  );
}
