"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { ArrowLeft, BookOpen, Bug, Download, FileText, HelpCircle, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import { BUILD_COMMIT, WEB_BUNDLE_VERSION } from "@/lib/app-version";

const copy = (isHindi: boolean, en: string, hi: string) => isHindi ? hi : en;
function redactUserText(value: string) {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted email]")
    .replace(/\bBearer\s+[^\s]+/gi, "[redacted credential]")
    .replace(/\b(password|passcode|token|secret|api[\s_-]*key|authorization)\b\s*[:=]\s*[^\s,;]+/gi, "$1=[redacted]")
    .replace(/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, "[redacted token]")
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/gi, "[redacted token]")
    .replace(/\b(?:sk|pk)_(?:live|test)_[A-Za-z0-9_-]{8,}\b/gi, "[redacted token]")
    .replace(/https?:\/\/[^\s]+/gi, "[URL redacted]")
    .replace(/(?:\+?\d[\d\s().-]{8,}\d)/g, "[redacted number]")
    .replace(/\s+/g, " ").trim().slice(0, 2400);
}

export default function HelpCenterPage() {
  const { lang } = useLanguage();
  const isHindi = lang === "hi";
  const pathname = usePathname() || "/";
  const [online, setOnline] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [category, setCategory] = useState("Bug");
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [report, setReport] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setOnline(navigator.onLine));
    const onOnline = () => window.requestAnimationFrame(() => setOnline(true));
    const onOffline = () => window.requestAnimationFrame(() => setOnline(false));
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);
  useEffect(() => {
    if (!reportOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setReportOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [reportOpen]);

  const buildReport = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const safeSummary = redactUserText(summary);
    const safeDetails = redactUserText(details);
    if (!safeSummary) { setNotice(copy(isHindi, "Add a short issue summary first.", "पहले समस्या का संक्षिप्त सार लिखें।")); return; }
    const currentPath = typeof window !== "undefined" ? window.location.pathname : pathname;
    const safeRoute = currentPath.split(/[?#]/, 1)[0].replace(/[^a-zA-Z0-9/_-]/g, "").slice(0, 220) || "/";
    setReport([
      "HariRam AWPL Hub — Support report",
      "Build: " + WEB_BUNDLE_VERSION,
      "Commit: " + BUILD_COMMIT,
      "Route: " + safeRoute,
      "Offline: " + String(!online),
      "Category: " + category,
      "Summary: " + safeSummary,
      "Details: " + (safeDetails || "Not provided"),
      "Privacy: URL query strings, fragments, credentials, email addresses and phone-like numbers are removed or redacted.",
    ].join("\n"));
    setNotice(copy(isHindi, "Report prepared on this device. Review it before sharing.", "रिपोर्ट इसी डिवाइस पर तैयार हुई है। साझा करने से पहले इसकी समीक्षा करें।"));
  };
  const downloadReport = () => {
    if (!report) return;
    const blob = new Blob([report], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "hariram-support-report.txt";
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
  };
  const copyReport = async () => {
    if (!report) return;
    try { await navigator.clipboard.writeText(report); setNotice(copy(isHindi, "Sanitized report copied. Choose where to share it.", "साफ़ की गई रिपोर्ट कॉपी हो गई। इसे कहाँ साझा करना है, यह आप चुनें।")); }
    catch { downloadReport(); setNotice(copy(isHindi, "Clipboard unavailable; report downloaded instead.", "क्लिपबोर्ड उपलब्ध नहीं है; रिपोर्ट डाउनलोड कर दी गई है।")); }
  };

  const link = "flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-black/10 px-3 text-xs font-bold text-[#FAF8F5]/85 hover:border-[#C69B3C]/35";
  const panel = "rounded-[22px] border border-[#C69B3C]/20 bg-[#1A2E22]/80 p-5 backdrop-blur-xl sm:p-6";
  return <main className="mx-auto min-h-[70vh] max-w-4xl px-4 pb-28 pt-8 sm:px-6">
    <Link href="/settings/" className="inline-flex items-center gap-2 text-xs font-bold text-[#C69B3C]"><ArrowLeft size={14} />{copy(isHindi, "Settings", "सेटिंग्स")}</Link>
    <p className="mt-6 text-[10px] font-black uppercase tracking-[.22em] text-[#C69B3C]">{copy(isHindi, "SUPPORT", "सहायता")}</p>
    <h1 className="mt-2 text-3xl font-black text-[#FAF8F5] sm:text-4xl">{copy(isHindi, "Help & FAQ", "सहायता और सामान्य प्रश्न")}</h1>
    <p className="mt-2 max-w-2xl text-sm leading-6 text-[#FAF8F5]/65">{copy(isHindi, "Find guidance for your account, catalogue, orders and offline access. Reports are generated locally and are never submitted automatically.", "खाते, कैटलॉग, ऑर्डर और ऑफ़लाइन उपयोग के लिए सहायता देखें। रिपोर्ट स्थानीय रूप से बनती है और अपने आप कहीं नहीं भेजी जाती।")}</p>

    <section id="faq" data-testid="help-faq-section" className={panel + " mt-6"} aria-labelledby="help-topics-title">
      <div className="flex items-center gap-3"><HelpCircle className="text-[#C69B3C]" size={19} /><h2 id="help-topics-title" className="text-sm font-black text-[#FAF8F5]">{copy(isHindi, "Help & FAQ", "सहायता और सामान्य प्रश्न")}</h2></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {[
          [copy(isHindi, "Account & Google sign-in", "खाता और Google साइन-इन"), copy(isHindi, "Open Settings → Account to check your sign-in state. If sign-in does not complete, check your connection and try again.", "साइन-इन स्थिति देखने के लिए सेटिंग्स → खाता खोलें। साइन-इन पूरा न हो तो कनेक्शन जाँचकर फिर प्रयास करें।")],
          [copy(isHindi, "Catalogue, MRP & availability", "कैटलॉग, एमआरपी और उपलब्धता"), copy(isHindi, "Listed MRP, pack details and availability must be reconfirmed before acceptance. Products under review are not an orderable promise.", "स्वीकृति से पहले सूचीबद्ध एमआरपी, पैक विवरण और उपलब्धता की दोबारा पुष्टि आवश्यक है। समीक्षा में उत्पाद ऑर्डर की गारंटी नहीं है।")],
          [copy(isHindi, "Offline catalogue", "ऑफ़लाइन कैटलॉग"), copy(isHindi, "Use the bundled offline catalogue when the network is unavailable. Refresh Now in Settings checks published files and reloads this page.", "नेटवर्क न होने पर बंडल ऑफ़लाइन कैटलॉग खोलें। सेटिंग्स में अभी रीफ़्रेश करें प्रकाशित फ़ाइलें जाँचकर पृष्ठ दोबारा खोलता है।")],
          [copy(isHindi, "Order enquiry & delivery", "ऑर्डर पूछताछ और डिलीवरी"), copy(isHindi, "An enquiry is not order acceptance. The store must confirm stock, final MRP and delivery before proceeding.", "पूछताछ ऑर्डर स्वीकृति नहीं है। आगे बढ़ने से पहले स्टोर स्टॉक, अंतिम एमआरपी और डिलीवरी की पुष्टि करेगा।")],
        ].map(([heading, body]) => <article key={heading} className="rounded-xl border border-white/10 bg-black/10 p-4"><h3 className="text-xs font-black text-[#FAF8F5]">{heading}</h3><p className="mt-2 text-xs leading-5 text-[#FAF8F5]/60">{body}</p></article>)}
      </div>
    </section>

    <section className={panel + " mt-4"} aria-labelledby="help-links-title">
      <div className="flex items-center gap-3"><BookOpen className="text-[#C69B3C]" size={19} /><h2 id="help-links-title" className="text-sm font-black text-[#FAF8F5]">{copy(isHindi, "Help Center links", "सहायता केंद्र लिंक")}</h2></div>
      <nav className="mt-4 grid gap-2 sm:grid-cols-2" aria-label={copy(isHindi, "Help Center links", "सहायता केंद्र लिंक")}>
        <Link className={link} href="/settings/"><SlidersHorizontal size={15} className="text-[#C69B3C]" /><span className="flex-1">{copy(isHindi, "Settings & App Info", "सेटिंग्स और ऐप जानकारी")}</span></Link>
        <Link className={link} href="/privacy/"><ShieldCheck size={15} className="text-[#C69B3C]" /><span className="flex-1">{copy(isHindi, "Privacy Policy", "गोपनीयता नीति")}</span></Link>
        <Link className={link} href="/terms/"><FileText size={15} className="text-[#C69B3C]" /><span className="flex-1">{copy(isHindi, "Terms of Use", "उपयोग की शर्तें")}</span></Link>
        <Link className={link} href="/licenses/"><BookOpen size={15} className="text-[#C69B3C]" /><span className="flex-1">{copy(isHindi, "Third-Party Licenses", "तृतीय-पक्ष लाइसेंस")}</span></Link>
        <a className={link} href="/hari-ram-awpl-store/android-offline/offline.html"><Download size={15} className="text-[#C69B3C]" /><span className="flex-1">{copy(isHindi, "Offline catalogue", "ऑफ़लाइन कैटलॉग")}</span></a>
      </nav>
    </section>

    <section className={panel + " mt-4"} aria-labelledby="issue-report-title">
      <div className="flex items-center gap-3"><Bug className="text-[#C69B3C]" size={19} /><div><h2 id="issue-report-title" className="text-sm font-black text-[#FAF8F5]">{copy(isHindi, "Help, Feedback & Report Issue", "सहायता, प्रतिक्रिया और समस्या रिपोर्ट")}</h2><p className="mt-1 text-xs text-[#FAF8F5]/55">{copy(isHindi, "Create a structured, privacy-filtered report for this screen.", "इस स्क्रीन के लिए संरचित और गोपनीयता-जाँची रिपोर्ट बनाएँ।")}</p></div></div>
      <div className="mt-4 flex flex-wrap items-center gap-3"><span className="inline-flex items-center gap-2 text-xs text-[#FAF8F5]/60"><span className={`h-2 w-2 rounded-full ${online ? "bg-emerald-300" : "bg-amber-300"}`} />{online ? copy(isHindi, "Currently online", "अभी ऑनलाइन") : copy(isHindi, "Currently offline", "अभी ऑफ़लाइन")}</span>
        <button type="button" data-testid="open-issue-report" onClick={() => { setReportOpen(true); setNotice(""); }} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#C69B3C]/35 bg-[#C69B3C]/15 px-4 text-xs font-black text-[#FAF8F5]"><Bug size={15} />{copy(isHindi, "Report an issue", "समस्या रिपोर्ट करें")}</button></div>
      <p className="mt-3 text-[10px] leading-5 text-[#FAF8F5]/40">{copy(isHindi, "The report contains build, commit, route and online/offline state. URL query strings, fragments and account data are excluded.", "रिपोर्ट में बिल्ड, कमिट, रूट और ऑनलाइन/ऑफ़लाइन स्थिति शामिल होती है। URL क्वेरी, फ्रैगमेंट और खाता डेटा शामिल नहीं होते।")}</p>
    </section>

    {reportOpen && <div className="fixed inset-0 z-[220] grid place-items-center overflow-y-auto bg-black/75 p-3 backdrop-blur-md" data-testid="issue-report-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setReportOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="issue-dialog-title" className="my-auto max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-[24px] border border-[#C69B3C]/30 bg-[#1A2E22] p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between gap-3"><h2 id="issue-dialog-title" className="text-base font-black text-[#FAF8F5]">{copy(isHindi, "Create issue report", "समस्या रिपोर्ट बनाएँ")}</h2><button type="button" onClick={() => setReportOpen(false)} aria-label={copy(isHindi, "Close report form", "रिपोर्ट फ़ॉर्म बंद करें")} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-[#FAF8F5]"><X size={17} /></button></div>
        {!report ? <form className="mt-5 space-y-4" onSubmit={buildReport}>
          <label className="block text-xs font-bold text-[#FAF8F5]/80">{copy(isHindi, "Issue type", "समस्या का प्रकार")}<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-white/15 bg-[#0D4C3C] px-3 text-sm text-[#FAF8F5]"><option>Bug</option><option>Feedback</option><option>Account</option><option>Catalogue</option><option>Offline access</option><option>Order enquiry</option></select></label>
          <label className="block text-xs font-bold text-[#FAF8F5]/80">{copy(isHindi, "Short summary", "संक्षिप्त सार")}<input value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={180} required className="mt-2 min-h-11 w-full rounded-xl border border-white/15 bg-white/[0.05] px-3 text-sm text-[#FAF8F5]" placeholder={copy(isHindi, "What happened?", "क्या समस्या हुई?")} /></label>
          <label className="block text-xs font-bold text-[#FAF8F5]/80">{copy(isHindi, "Details (do not include passwords or payment details)", "विवरण (पासवर्ड या भुगतान विवरण न लिखें)")}<textarea value={details} onChange={(event) => setDetails(event.target.value)} maxLength={3000} rows={5} className="mt-2 w-full resize-y rounded-xl border border-white/15 bg-white/[0.05] p-3 text-sm leading-6 text-[#FAF8F5]" placeholder={copy(isHindi, "Steps to reproduce, expected result and what you saw…", "समस्या दोहराने के चरण, अपेक्षित परिणाम और दिखा परिणाम…")} /></label>
          <p className="text-[10px] leading-5 text-[#FAF8F5]/45">{copy(isHindi, "Before export, emails, phone-like numbers, credentials and pasted URLs are redacted. The report is not sent automatically.", "रिपोर्ट से पहले ईमेल, फ़ोन जैसे नंबर, क्रेडेंशियल और पेस्ट किए गए URL छिपाए जाते हैं। रिपोर्ट अपने आप नहीं भेजी जाती।")}</p>
          {notice && <p role="status" className="text-xs text-[#C69B3C]">{notice}</p>}
          <button type="submit" className="min-h-11 w-full rounded-xl bg-[#C69B3C] px-4 text-xs font-black text-[#1A2E22]">{copy(isHindi, "Prepare sanitized report", "साफ़ रिपोर्ट तैयार करें")}</button>
        </form> : <div className="mt-5 space-y-4"><p role="status" className="text-xs text-[#C69B3C]">{notice}</p><pre data-testid="issue-report-preview" className="max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-black/20 p-3 text-[10px] leading-5 text-[#FAF8F5]/80">{report}</pre>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void copyReport()} className="min-h-11 flex-1 rounded-xl bg-[#C69B3C] px-3 text-xs font-black text-[#1A2E22]">{copy(isHindi, "Copy report", "रिपोर्ट कॉपी करें")}</button><button type="button" onClick={downloadReport} className="min-h-11 flex-1 rounded-xl border border-white/15 px-3 text-xs font-bold text-[#FAF8F5]"><Download size={14} className="mr-1 inline" />{copy(isHindi, "Download report", "रिपोर्ट डाउनलोड करें")}</button></div>
          <button type="button" onClick={() => { setReport(""); setNotice(""); }} className="min-h-10 text-xs font-bold text-[#FAF8F5]/55">{copy(isHindi, "Edit report", "रिपोर्ट संपादित करें")}</button>
        </div>}
      </section>
    </div>}
    <div className="mt-6"><Link href="/" className="inline-flex items-center gap-2 text-xs font-bold text-[#FAF8F5]/55"><ArrowLeft size={14} />{copy(isHindi, "Back to catalog", "कैटलॉग पर वापस जाएँ")}</Link></div>
  </main>;
}
