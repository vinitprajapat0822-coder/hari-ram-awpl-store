"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

export type AddressLabel = "home" | "shop" | "office";

type Props = {
  onLandmarkChange: (value: string) => void;
  onAddressLabelChange: (value: AddressLabel) => void;
};

const STORAGE_KEY = "hari-ram-address-landmark-draft-v1";
const LABELS: AddressLabel[] = ["home", "shop", "office"];

export default function AddressLandmarkComposer({ onLandmarkChange, onAddressLabelChange }: Props) {
  const { t } = useLanguage();
  const [label, setLabel] = useState<AddressLabel>("home");
  const [landmark, setLandmark] = useState("");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const draft: unknown = JSON.parse(raw);
        if (draft && typeof draft === "object") {
          const candidate = draft as { label?: unknown; landmark?: unknown };
          if (LABELS.includes(candidate.label as AddressLabel)) setLabel(candidate.label as AddressLabel);
          if (typeof candidate.landmark === "string") setLandmark(candidate.landmark.slice(0, 120));
        }
      }
    } catch {
      // An invalid or unavailable local draft must not block checkout.
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    onLandmarkChange(landmark.trim());
    onAddressLabelChange(label);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ label, landmark: landmark.slice(0, 120) }));
    } catch {
      // Checkout remains usable when browser storage is disabled.
    }
  }, [hydrated, label, landmark, onAddressLabelChange, onLandmarkChange]);

  return (
    <section data-testid="address-landmark-composer" className="mt-4 rounded-xl border border-white/10 bg-white/[0.035] p-3 sm:p-4">
      <div className="flex items-center gap-2">
        <MapPin size={15} className="shrink-0 text-teal-100" aria-hidden="true" />
        <h2 className="text-xs font-extrabold text-white">{t("addressComposerTitle")}</h2>
      </div>
      <p className="mt-1 text-[10px] leading-5 text-white/65">{t("addressComposerHelp")}</p>
      <div role="group" aria-label={t("addressType")} className="mt-3 flex flex-wrap gap-2">
        {LABELS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={label === option}
            data-testid={`address-tag-${option}`}
            onClick={() => setLabel(option)}
            className={`min-h-10 rounded-full border px-4 text-xs font-bold transition-colors focus-visible:amber ${label === option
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
          value={landmark}
          onChange={(event) => setLandmark(event.target.value)}
          placeholder={t("addressLandmarkPlaceholder")}
          className="min-h-11 min-w-0 rounded-lg border border-white/15 bg-black/20 px-3 text-sm font-normal text-white placeholder:text-white/45 outline-none focus:border-teal-100/50"
        />
      </label>
      <p className="mt-2 text-[10px] leading-5 text-white/55">{t("addressDraftPrivacy")}</p>
    </section>
  );
}
