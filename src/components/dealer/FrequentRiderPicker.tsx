"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Bike, UserRound } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

export type FrequentRider = { riderName: string; riderPhone: string; vehicleDetails: string };

const MAX_SAVED_RIDERS = 5;
const STORAGE_PREFIX = "hari-ram-frequent-riders-v1:";
const CHANGE_EVENT = "hari-ram-frequent-riders-updated";

function storageKey(storeId: string | null) {
  return STORAGE_PREFIX + (storeId && /^[0-9a-f-]{36}$/i.test(storeId) ? storeId : "demo");
}

function subscribeRiderMemory(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function readRiderSnapshot(key: string) {
  try {
    return window.localStorage.getItem(key) ?? "[]";
  } catch {
    return "[]";
  }
}

function parseRiders(raw: string): FrequentRider[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((entry): entry is FrequentRider =>
      Boolean(entry && typeof entry === "object"
        && typeof entry.riderName === "string"
        && typeof entry.riderPhone === "string"
        && typeof entry.vehicleDetails === "string"),
    ).slice(0, MAX_SAVED_RIDERS) : [];
  } catch {
    return [];
  }
}

export function recordFrequentRider(storeId: string | null, rider: FrequentRider) {
  const name = rider.riderName.trim().slice(0, 100);
  const phone = rider.riderPhone.trim().slice(0, 32);
  const vehicle = rider.vehicleDetails.trim().slice(0, 100);
  if (!name || phone.replace(/\D/g, "").length < 10 || !vehicle || typeof window === "undefined") return;
  try {
    const key = storageKey(storeId);
    const saved = parseRiders(window.localStorage.getItem(key) ?? "[]");
    const withoutDuplicate = saved.filter((entry) =>
      !(entry.riderName === name && entry.riderPhone === phone && entry.vehicleDetails === vehicle),
    );
    window.localStorage.setItem(key, JSON.stringify([
      { riderName: name, riderPhone: phone, vehicleDetails: vehicle },
      ...withoutDuplicate,
    ].slice(0, MAX_SAVED_RIDERS)));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Rider assignment works even when local persistence is disabled.
  }
}

type Props = { storeId: string | null; onSelect: (rider: FrequentRider) => void };

export default function FrequentRiderPicker({ storeId, onSelect }: Props) {
  const { t } = useLanguage();
  const key = storageKey(storeId);
  const raw = useSyncExternalStore(
    subscribeRiderMemory,
    () => readRiderSnapshot(key),
    () => "[]",
  );
  const riders = useMemo(() => parseRiders(raw), [raw]);

  return (
    <div data-testid="frequent-rider-picker" className="mt-3 rounded-xl border border-white/10 bg-black/15 p-3 sm:col-span-2">
      <div className="flex items-center gap-2 text-xs font-bold text-white/85"><UserRound size={14} aria-hidden="true" />{t("frequentRidersTitle")}</div>
      {riders.length === 0
        ? <p className="mt-2 text-[10px] leading-5 text-white/55">{t("frequentRidersEmpty")}</p>
        : <div className="mt-2 flex min-w-0 flex-wrap gap-2">
            {riders.map((rider, index) => (
              <button key={rider.riderName + rider.riderPhone + index} type="button" data-testid="frequent-rider-option" onClick={() => onSelect(rider)} className="focus-visible:amber inline-flex min-h-10 min-w-0 max-w-full items-center gap-2 rounded-lg border border-teal-100/20 bg-teal-100/[0.06] px-3 text-left text-[10px] font-semibold text-teal-50">
                <Bike size={13} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0"><span className="block break-words">{rider.riderName}</span><span className="block break-all text-white/55">{rider.riderPhone}</span></span>
              </button>
            ))}
          </div>}
    </div>
  );
}
