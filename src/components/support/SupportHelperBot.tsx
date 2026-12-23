"use client";

import { useState } from "react";
import { ChevronDown, Headphones, MessageCircle } from "lucide-react";
import { getWhatsAppUrl } from "@/store/useStore";
import { useLanguage } from "@/i18n/useLanguage";
import { useAuthGate } from "@/components/auth/AuthGateProvider";

export default function SupportHelperBot() {
  const [expanded, setExpanded] = useState(0);
  const { t } = useLanguage();
  const { user, openAuthGate } = useAuthGate();
  const faqs = [
    [t("supportFaqOrderQuestion"), t("supportFaqOrderAnswer")],
    [t("supportFaqEnquiryQuestion"), t("supportFaqEnquiryAnswer")],
    [t("supportFaqDeliveryQuestion"), t("supportFaqDeliveryAnswer")],
  ];
  const handoff = () => {
    if (!user) { openAuthGate("protected"); return; }
    const url = getWhatsAppUrl([t("supportHeading"), t("supportHelp"), t("authGateBody")].join("\n"));
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <section data-testid="support-helper-bot" className="rounded-[22px] border border-white/15 bg-white/[0.045] p-3">
      <div className="flex items-center gap-2 text-cyan-50"><Headphones size={17} /><h3 className="text-xs font-extrabold">{t("supportLabel")}</h3></div>
      <p className="mt-1 text-[10px] leading-5 text-white/60">{t("supportHelp")}</p>
      <div className="mt-3 space-y-2">
        {faqs.map(([question, answer], index) => (
          <div key={question} className="overflow-hidden rounded-xl border border-white/10 bg-black/15">
            <button type="button" aria-expanded={expanded === index} onClick={() => setExpanded((current) => current === index ? -1 : index)} className="flex min-h-11 w-full items-center justify-between gap-2 px-3 text-left text-[11px] font-bold text-white/90">
              {question}<ChevronDown size={14} className={expanded === index ? "rotate-180" : ""} />
            </button>
            {expanded === index && <p className="px-3 pb-3 text-[10px] leading-5 text-white/65">{answer}</p>}
          </div>
        ))}
      </div>
      <button type="button" onClick={handoff} className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-100/25 bg-emerald-100/[0.07] text-[10px] font-extrabold text-emerald-50">
        <MessageCircle size={14} /> {t("supportWhatsAppHandoff")}
      </button>
    </section>
  );
}
