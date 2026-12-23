"use client";

import type { OrderLanguage } from "@/types/order";
import { useLanguage } from "@/i18n/useLanguage";

type Props = {
  value: OrderLanguage;
  onChange: (language: OrderLanguage) => void;
};

export default function WhatsAppLanguageToggle({ value, onChange }: Props) {
  const { t } = useLanguage();

  return (
    <div data-testid="whatsapp-language-toggle" className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
      <p className="text-xs font-semibold text-white/90">{t("whatsappLanguage")}</p>
      <div role="group" aria-label={t("whatsappLanguage")} className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          data-testid="whatsapp-language-en"
          aria-pressed={value === "en"}
          onClick={() => onChange("en")}
          className={"min-h-11 rounded-lg border px-3 text-xs font-bold transition-colors focus-visible:amber " + (value === "en" ? "border-teal-100/35 bg-teal-100/10 text-teal-50" : "border-white/10 bg-white/[0.035] text-white/75")}
        >
          {t("english")}
        </button>
        <button
          type="button"
          data-testid="whatsapp-language-hi"
          aria-pressed={value === "hi"}
          onClick={() => onChange("hi")}
          className={"min-h-11 rounded-lg border px-3 text-xs font-bold transition-colors focus-visible:amber " + (value === "hi" ? "border-teal-100/35 bg-teal-100/10 text-teal-50" : "border-white/10 bg-white/[0.035] text-white/75")}
        >
          {t("hindi")}
        </button>
      </div>
      <p className="mt-2 text-[10px] leading-5 text-white/60">{t("whatsappLanguageHint")}</p>
    </div>
  );
}
