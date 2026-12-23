"use client";

import { useLanguage } from "@/i18n/useLanguage";

export type DealerDashboardTab = "orders" | "enquiries";

export default function DashboardModeSwitch({
  value, onChange, pendingEnquiries,
}: {
  value: DealerDashboardTab;
  onChange: (value: DealerDashboardTab) => void;
  pendingEnquiries: number;
}) {
  const { t } = useLanguage();
  return (
    <div data-testid="dealer-dashboard-mode-switch" role="tablist" aria-label={t("storeDashboardTitle")} className="mb-5 grid grid-cols-2 gap-2 rounded-2xl border border-white/12 bg-slate-950/35 p-1.5">
      <button type="button" role="tab" aria-selected={value === "orders"} data-testid="dealer-orders-tab" onClick={() => onChange("orders")} className={`relative min-h-11 rounded-xl px-3 text-xs font-extrabold transition-colors ${value === "orders" ? "bg-white/15 text-white shadow-inner" : "text-white/60"}`}>
        {t("dashboardOrders")}
      </button>
      <button type="button" role="tab" aria-selected={value === "enquiries"} data-testid="dealer-enquiries-tab" onClick={() => onChange("enquiries")} className={`relative min-h-11 rounded-xl px-3 text-xs font-extrabold transition-colors ${value === "enquiries" ? "bg-white/15 text-white shadow-inner" : "text-white/60"}`}>
        {t("dashboardEnquiries")}
        {pendingEnquiries > 0 && <span data-testid="dealer-enquiry-pending-count" className="ml-2 inline-grid min-h-5 min-w-5 place-items-center rounded-full bg-fuchsia-200 px-1 text-[9px] font-black text-slate-950">{pendingEnquiries > 99 ? "99+" : pendingEnquiries}</span>}
      </button>
    </div>
  );
}
