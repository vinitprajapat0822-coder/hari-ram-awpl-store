"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, MapPinned, Store as StoreIcon } from "lucide-react";
import GlassCard from "@/components/GlassCard";
import LocationPicker from "@/components/LocationPicker";
import { useLanguage } from "@/i18n/useLanguage";
import { useLocation } from "@/providers/LocationProvider";
import { mockStores } from "@/data/mockStores";
import { findNearestStores } from "@/lib/stores/nearest";
import { getLocalizedStoreLabels } from "@/lib/stores/labels";

export default function StoreAvailabilityCard() {
  const { lang, t } = useLanguage();
  const { location, selectedStoreId, selectStore, ready } = useLocation();
  const [clock, setClock] = useState(0);

  useEffect(() => {
    queueMicrotask(() => setClock(Date.now()));
  }, []);

  const stores = useMemo(() => {
    if (!location) return [];
    return findNearestStores(location, mockStores, new Date(clock || 0), 3);
  }, [location, clock]);

  const selectedStore = stores.find((store) => store.id === selectedStoreId) ?? null;
  const formatter = useMemo(() => new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }), [lang]);

  return (
    <GlassCard className="mb-5 rounded-[22px] p-4 sm:p-5" noPress data-testid="store-availability-card">
      <div className="mb-4 flex items-center gap-2">
        <MapPinned size={17} className="text-teal-100/80" aria-hidden="true" />
        <h2 className="text-sm font-extrabold text-white">{t("nearestStoresTitle")}</h2>
      </div>

      <LocationPicker />

      {!ready ? (
        <p className="mt-4 text-xs text-white/55" role="status">{t("locationLoading")}</p>
      ) : !location ? (
        <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-3 text-xs leading-5 text-white/65">{t("locationRequiredForDistance")}</p>
      ) : stores.length === 0 ? (
        <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.025] px-3 py-3 text-xs leading-5 text-white/65">{t("distanceUnavailable")}</p>
      ) : (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-white/85">{t("nearestStoresDescription")}</p>
            {selectedStore && <span className="inline-flex items-center gap-1 rounded-full bg-teal-100/[0.10] px-2.5 py-1 text-[10px] font-semibold text-teal-100"><CheckCircle2 size={12} aria-hidden="true" />{t("selectedStoreForEnquiry")}</span>}
          </div>

          {stores.map((store, index) => {
            const selected = store.id === selectedStoreId;
            const storeLabels = getLocalizedStoreLabels(store, lang);
            return (
              <article key={store.id} data-testid="nearest-store" className={"rounded-xl border p-3 " + (selected ? "border-teal-100/30 bg-teal-100/[0.055]" : "border-white/10 bg-white/[0.025]")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-teal-100/80"><StoreIcon size={16} aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white">{storeLabels.name}</p>
                      <p className="mt-0.5 text-[10px] text-white/60">{storeLabels.city}, {storeLabels.state}</p>
                      <p className="mt-1 text-[10px] text-white/50">{t("mockAddressPlaceholder")}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-amber-200/20 bg-amber-200/[0.07] px-2 py-1 text-[9px] font-bold text-amber-100">{t("mockStoreBadge")}</span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-white/75">
                    {formatter.format(store.distanceKm)} {t("distanceKilometres")}
                  </span>
                  <span className={"rounded-full border px-2 py-1 " + (store.isOpen ? "border-emerald-200/20 bg-emerald-200/[0.06] text-emerald-100" : "border-white/10 bg-white/[0.04] text-white/65")}>
                    {store.isOpen ? t("storeOpenDemo") : t("storeClosedDemo")}
                  </span>
                  <span className="text-white/40">{t("storeRankLabel")} {index + 1}</span>
                </div>

                <button
                  type="button"
                  data-testid="select-demo-store"
                  aria-pressed={selected}
                  onClick={() => selectStore(selected ? null : store.id)}
                  className={"mt-3 flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[10px] font-bold transition-colors " + (selected ? "border-teal-100/25 bg-teal-100/[0.10] text-teal-50" : "border-white/10 bg-white/[0.035] text-white/80 hover:bg-white/[0.07]")}
                >
                  {selected && <CheckCircle2 size={13} aria-hidden="true" />}
                  {selected ? t("selectedStoreForEnquiry") : t("selectStoreForEnquiry")}
                </button>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-4 space-y-2 rounded-xl border border-amber-200/15 bg-amber-100/[0.035] p-3">
        <p className="text-[10px] leading-5 text-amber-50/85">{t("mockStoresDisclaimer")}</p>
        <p className="text-[10px] leading-5 text-white/55">{t("capacityPriorityNote")}</p>
      </div>
    </GlassCard>
  );
}
