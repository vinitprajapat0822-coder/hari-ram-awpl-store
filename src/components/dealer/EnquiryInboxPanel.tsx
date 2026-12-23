"use client";

import { useState } from "react";
import { MessageCircle, CheckCircle2, XCircle } from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { useLanguage } from "@/i18n/useLanguage";
import type { CustomerEnquiry } from "@/types/enquiry";

export default function EnquiryInboxPanel({
  enquiries, supabase, onChanged,
}: {
  enquiries: CustomerEnquiry[];
  supabase: SupabaseClient;
  onChanged: () => void;
}) {
  const { t } = useLanguage();
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");

  const reply = (item: CustomerEnquiry, language: "en" | "hi") => {
    const digits = item.customer_phone.replace(/\D/g, "");
    const phone = digits.length === 10 ? "91" + digits : digits;
    if (phone.length < 10 || phone.length > 15) return;
    const text = language === "hi"
      ? `नमस्ते ${item.customer_name}, आपकी पूछताछ ${item.enquiry_code} प्राप्त हुई है। विषय: ${item.topic}। हम जल्द जवाब देंगे।`
      : `Hello ${item.customer_name}, we received your enquiry ${item.enquiry_code}. Topic: ${item.topic}. We will follow up shortly.`;
    window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(text), "_blank", "noopener,noreferrer");
  };

  const updateStatus = async (item: CustomerEnquiry, status: "replied" | "closed") => {
    setSaving(item.id);
    setError("");
    const { error: updateError } = await supabase.from("enquiries").update({ status }).eq("id", item.id);
    setSaving(null);
    if (updateError) { setError(updateError.message); return; }
    onChanged();
  };

  return (
    <section data-testid="dealer-enquiry-inbox" className="space-y-3">
      {error && <p role="alert" className="text-xs text-rose-100">{error}</p>}
      {enquiries.length === 0 && <p className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 text-sm text-white/60">{t("noEnquiries")}</p>}
      {enquiries.map((item) => (
        <article key={item.id} className="rounded-2xl border border-white/12 bg-white/[0.045] p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-black tracking-wide text-fuchsia-100">{item.enquiry_code}</p>
              <h3 className="mt-1 break-words text-sm font-extrabold text-white">{item.topic}</h3>
              <p className="mt-1 text-xs text-white/65">{item.customer_name} · {item.customer_phone}</p>
            </div>
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-bold text-white/75">{t(item.status === "new" ? "enquiryNew" : item.status === "replied" ? "enquiryReplied" : item.status === "closed" ? "enquiryClosed" : "enquiryConverted")}</span>
          </div>
          <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-6 text-white/75">{item.message}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => reply(item, "en")} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-emerald-100/20 bg-emerald-100/[0.07] px-3 text-[10px] font-bold text-emerald-50"><MessageCircle size={13} />{t("enquiryReplyEn")}</button>
            <button type="button" onClick={() => reply(item, "hi")} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-emerald-100/20 bg-emerald-100/[0.07] px-3 text-[10px] font-bold text-emerald-50"><MessageCircle size={13} />{t("enquiryReplyHi")}</button>
            {item.status !== "replied" && <button type="button" disabled={saving === item.id} onClick={() => void updateStatus(item, "replied")} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-cyan-100/20 bg-cyan-100/[0.07] px-3 text-[10px] font-bold text-cyan-50"><CheckCircle2 size={13} />{t("enquiryMarkReplied")}</button>}
            {item.status !== "closed" && <button type="button" disabled={saving === item.id} onClick={() => void updateStatus(item, "closed")} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-rose-100/20 bg-rose-100/[0.06] px-3 text-[10px] font-bold text-rose-50"><XCircle size={13} />{t("enquiryMarkClosed")}</button>}
          </div>
        </article>
      ))}
    </section>
  );
}
