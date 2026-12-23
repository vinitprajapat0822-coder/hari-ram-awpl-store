"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { getWhatsAppUrl } from "@/store/useStore";
import { useStore } from "@/store/useStore";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { useLanguage } from "@/i18n/useLanguage";
import type { Product } from "@/data/products";

export default function ProductEnquirySheet({
  product, onClose,
}: {
  product: Product;
  onClose: () => void;
}) {
  const { lang, setLang, t } = useLanguage();
  const { user: authUser, openAuthGate } = useAuthGate();
  const profile = useStore((state) => state.user);
  const [topic, setTopic] = useState("product");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [savedCode, setSavedCode] = useState("");

  const topicLabel = topic === "availability" ? t("enquiryTopicAvailability")
    : topic === "usage" ? t("enquiryTopicUsage")
      : topic === "other" ? t("enquiryTopicOther") : t("enquiryTopicProduct");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!authUser) { openAuthGate("enquiry"); return; }
    if (!message.trim()) { setError(t("enquiryNoMessage")); return; }

    const name = profile.name.trim()
      || (typeof authUser.user_metadata?.full_name === "string" ? authUser.user_metadata.full_name.trim() : "")
      || authUser.email?.split("@")[0]
      || "";
    const phone = profile.phone.trim()
      || (typeof authUser.phone === "string" ? authUser.phone : "");
    if (!name || !phone) {
      setError(t("profileRequiredNameAddress"));
      return;
    }

    setBusy(true);
    setError("");
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;

    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: insertError } = await supabase.from("enquiries").insert({
        customer_id: authUser.id,
        customer_name: name,
        customer_phone: phone,
        product_id: product.id,
        topic: topicLabel,
        message: message.trim().slice(0, 4000),
        language: lang,
        status: "new",
      }).select("enquiry_code").single();

      if (insertError || !data?.enquiry_code) throw insertError ?? new Error(t("enquiryError"));
      const code = data.enquiry_code as string;
      setSavedCode(code);

      const productName = lang === "hi" && product.nameHi ? product.nameHi : product.name;
      const whatsappMessage = lang === "hi"
        ? [
          "हरि राम AWPL स्टोर — उत्पाद पूछताछ",
          "पूछताछ कोड: " + code,
          "उत्पाद: " + productName,
          "विषय: " + topicLabel,
          "सवाल: " + message.trim(),
          "यह केवल ENQ पूछताछ है, AWPL ऑर्डर नहीं। All India enquiry.",
        ].join("\n")
        : [
          "Hari Ram AWPL Store — Product Enquiry",
          "Enquiry code: " + code,
          "Product: " + productName,
          "Topic: " + topicLabel,
          "Question: " + message.trim(),
          "This is an ENQ enquiry only, not an AWPL order. All India enquiry.",
        ].join("\n");
      const url = getWhatsAppUrl(whatsappMessage);
      if (url && popup && !popup.closed) popup.location.href = url;
      else if (url) window.open(url, "_blank", "noopener,noreferrer");
      else if (popup && !popup.closed) popup.close();
    } catch (cause) {
      if (popup && !popup.closed) popup.close();
      setError(cause instanceof Error ? cause.message : t("enquiryError"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-[105] flex items-end justify-center bg-slate-950/65 p-0 backdrop-blur-[4px] sm:items-center sm:p-4"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
      >
        <motion.section role="dialog" aria-modal="true" aria-labelledby="product-enquiry-title" data-testid="product-enquiry-sheet"
          className="w-full max-w-lg rounded-t-[28px] border border-white/15 bg-slate-950/90 p-5 shadow-[0_-20px_80px_rgba(0,0,0,.45)] backdrop-blur-2xl sm:rounded-[28px] sm:p-6"
          initial={{ y: 36, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 24, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        >
          <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/20 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-fuchsia-100/80">{t("enquiryAllIndia")}</p>
              <h2 id="product-enquiry-title" className="mt-1 text-lg font-black text-white">{t("enquiryTitle")}</h2>
              <p className="mt-2 text-xs leading-5 text-white/60">{t("enquiryBody")}</p>
            </div>
            <button type="button" aria-label={t("close")} onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/12 bg-white/[0.05] text-white"><X size={17} /></button>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-xs font-bold text-cyan-50">{lang === "hi" && product.nameHi ? product.nameHi : product.name}</p>
            <div role="group" aria-label={t("whatsappLanguage")} className="language-switcher shrink-0">
              <button type="button" onClick={() => setLang("en")} aria-pressed={lang === "en"}>EN</button>
              <button type="button" onClick={() => setLang("hi")} aria-pressed={lang === "hi"}>हिंदी</button>
            </div>
          </div>

          {savedCode ? (
            <div className="mt-5 rounded-2xl border border-emerald-100/20 bg-emerald-100/[0.06] p-4">
              <p className="text-xs font-bold text-emerald-50">{t("enquirySaved")}</p>
              <p data-testid="saved-enquiry-code" className="mt-2 text-xl font-black tracking-wide text-white">{savedCode}</p>
              <p className="mt-2 text-[10px] leading-5 text-white/60">{t("enquiryBody")}</p>
              <a href="/orders/?tab=enquiries" className="mt-4 inline-flex min-h-10 items-center rounded-xl border border-emerald-100/25 bg-emerald-100/10 px-4 text-xs font-extrabold text-emerald-50">{t("myEnquiries")}</a>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-5 space-y-4">
              <label className="block text-xs font-bold text-white/80">
                {t("enquiryTopic")}
                <select value={topic} onChange={(event) => setTopic(event.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-white/15 bg-slate-900 px-3 text-sm text-white">
                  <option value="product">{t("enquiryTopicProduct")}</option>
                  <option value="availability">{t("enquiryTopicAvailability")}</option>
                  <option value="usage">{t("enquiryTopicUsage")}</option>
                  <option value="other">{t("enquiryTopicOther")}</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-white/80">
                {t("enquiryMessage")}
                <textarea required maxLength={4000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={t("enquiryMessagePlaceholder")} rows={4} className="mt-2 w-full resize-y rounded-xl border border-white/15 bg-white/[0.05] px-3 py-3 text-sm text-white placeholder:text-white/30 outline-none focus:border-cyan-100/50" />
              </label>
              {error && <p role="alert" className="text-xs text-rose-100">{error}</p>}
              <button type="submit" disabled={busy} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-cyan-100/30 bg-cyan-100/10 px-4 text-sm font-extrabold text-cyan-50 disabled:opacity-50">
                <MessageCircle size={16} />{busy ? t("enquirySubmitting") : t("enquirySubmit")}
              </button>
            </form>
          )}
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}
