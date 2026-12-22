"use client";

import { useMemo, useSyncExternalStore } from "react";
import { MapPin } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

export type AddressLabel = "home" | "shop" | "office";
export type AddressLandmarkDraft = { addressLabel: AddressLabel; landmark: string };

const STORAGE_KEY = "hari-ram-address-landmark-draft-v1";
const CHANGE_EVENT = "hari-ram-address-landmark-updated";
const SERVER_SNAPSHOT = "";

function subscribeAddressDraft(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function readAddressDraftSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function parseAddressDraft(raw: string): AddressLandmarkDraft {
  try {
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (!value || typeof value !== "object") return { addressLabel: "home", landmark: "" };
    const candidate = value as { addressLabel?: unknown; landmark?: unknown };
    const addressLabel: AddressLabel =
      candidate.addressLabel === "shop" || candidate.addressLabel === "office" ? candidate.addressLabel : "home";
    const landmark = typeof candidate.landmark === "string" ? candidate.landmark.slice(0, 120) : "";
    return { addressLabel, landmark };
  } catch {
    return { addressLabel: "home", landmark: "" };
  }
}

export function useAddressLandmarkDraft(): AddressLandmarkDraft {
  const raw = useSyncExternalStore(subscribeAddressDraft, readAddressDraftSnapshot, () => SERVER_SNAPSHOT);
  return useMemo(() => parseAddressDraft(raw), [raw]);
}

function saveAddressDraft(draft: AddressLandmarkDraft) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      addressLabel: draft.addressLabel,
      landmark: draft.landmark.slice(0, 120),
    }));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // The customer can still send an enquiry while storage is unavailable.
  }
}

export default function AddressLandmarkComposer() {
  const { t } = useLanguage();
  const draft = useAddressLandmarkDraft();

  return (
    <section data-testid="address-landmark-composer" className="mt-4 rounded-xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
      <div className="flex items-center gap-2">
        <MapPin size={15} className="shrink-0 text-teal-100" aria-hidden="true" />
        <h2 className="text-xs font-extrabold text-white">{t("addressComposerTitle")}</h2>
      </div>
      <p className="mt-1 text-[10px] leading-5 text-white/65">{t("addressComposerHelp")}</p>
      <div role="group" aria-label={t("addressType")} className="mt-3 flex flex-wrap gap-2">
        {(["home", "shop", "office"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={draft.addressLabel === option}
            data-testid={`address-tag-${option}`}
            onClick={() => saveAddressDraft({ ...draft, addressLabel: option })}
            className={`min-h-10 rounded-full border px-4 text-xs font-bold transition-colors focus-visible:amber ${draft.addressLabel === option
              ? "border-teal-100/35 bg-teal-100/15 text-teal-50"
              : "border-white/15 bg-white/[0.035] text-white/75 hover:bg-white/10"}`}
          >
            {t(option === "home" ? "addressTagHome" : option === "shop" ? "addressTagShop" : "addressTagOffice")}
          </button>
        ))}
      </div>
      <label className="mt-3 grid gap-1 text-xs font-semibold text-white/80">
        {t("addressLandmarkLabel")}
        <input
          data-testid="address-landmark-input"
          type="text"
          maxLength={120}
          value={draft.landmark}
          onChange={(event) => saveAddressDraft({ ...draft, landmark: event.target.value.slice(0, 120) })}
          placeholder={t("addressLandmarkPlaceholder")}
          className="min-h-11 min-w-0 rounded-lg border border-white/15 bg-black/20 px-3 text-sm font-normal text-white placeholder:text-white/45 outline-none focus:border-teal-100/50"
        />
      </label>
      <p className="mt-2 text-[10px] leading-5 text-white/55">{t("addressDraftPrivacy")}</p>
    </section>
  );
}
