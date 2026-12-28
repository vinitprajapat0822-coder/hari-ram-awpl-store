"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BookOpen, ChevronRight, CircleHelp, ExternalLink, FileText, Languages, LoaderCircle, LogOut, Palette, RefreshCw, Search, ShoppingCart, ShieldCheck, SlidersHorizontal, Smartphone, UserRound, Wifi, WifiOff } from "lucide-react";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { startGoogleOAuth } from "@/lib/google-oauth";
import { useLanguage } from "@/i18n/useLanguage";
import { notifyReducedMotionPreferenceChanged } from "@/hooks/useManualReducedMotion";
import { BUILD_COMMIT, WEB_BUNDLE_VERSION } from "@/lib/app-version";

const BASE_PATH = "/hari-ram-awpl-store";
const RELEASE_API = "https://api.github.com/repos/vinitprajapat0822-coder/hari-ram-awpl-store/releases/tags/latest";
type LanguageChoice = "en" | "hi" | "device";
type StorageSnapshot = { cacheCount: number; cacheEntries: number; serviceWorkers: number; catalogueCount: number | null; online: boolean; checkedAt: string };
const copy = (lang: "en" | "hi", en: string, hi: string) => lang === "hi" ? hi : en;

export default function SettingsHub() {
  const { lang, setLang } = useLanguage();
  const { user, authReady, signOut } = useAuthGate();
  const [search, setSearch] = useState("");
  const [languageChoice, setLanguageChoice] = useState<LanguageChoice>("en");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [busy, setBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [refreshMessage, setRefreshMessage] = useState("");
  const [storage, setStorage] = useState<StorageSnapshot | null>(null);
  const [apkDigest, setApkDigest] = useState("");
  const [digestState, setDigestState] = useState<"loading" | "ready" | "unavailable">("loading");
  const googleConnected = Boolean(user?.app_metadata?.provider === "google"
    || (Array.isArray(user?.app_metadata?.providers) && user.app_metadata.providers.includes("google"))
    || user?.identities?.some((identity) => identity.provider === "google"));

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        setLanguageChoice(window.localStorage.getItem("hr-language-mode") === "device" ? "device" : lang);
        const saved = window.localStorage.getItem("hr-reduced-motion");
        const enabled = saved === null ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : saved === "true";
        setReducedMotion(enabled);
        document.documentElement.dataset.reducedMotion = String(enabled);
      } catch { setLanguageChoice(lang); }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [lang]);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6500);
    fetch(RELEASE_API, { cache: "no-store", headers: { Accept: "application/vnd.github+json" }, signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Release metadata unavailable");
        return await response.json() as { assets?: Array<{ name?: string; digest?: string }> };
      })
      .then((release) => {
        const digest = release.assets?.find((asset) => asset.name === "hari-ram-awpl-store.apk")?.digest ?? "";
        if (/^sha256:[0-9a-f]{64}$/i.test(digest)) { setApkDigest(digest.slice(7)); setDigestState("ready"); }
        else setDigestState("unavailable");
      })
      .catch(() => setDigestState("unavailable"))
      .finally(() => window.clearTimeout(timeout));
    return () => { controller.abort(); window.clearTimeout(timeout); };
  }, []);

  const inspectStorage = useCallback(async () => {
    let cacheNames: string[] = [];
    let cacheEntries = 0;
    let serviceWorkers = 0;
    let catalogueCount: number | null = null;
    try {
      if ("caches" in window) {
        cacheNames = (await window.caches.keys()).filter((name) => /hariram|hari-ram-awpl-store/i.test(name));
        const counts = await Promise.all(cacheNames.map(async (name) => {
          try { return (await (await window.caches.open(name)).keys()).length; } catch { return 0; }
        }));
        cacheEntries = counts.reduce((sum, value) => sum + value, 0);
      }
    } catch { cacheNames = []; }
    try {
      serviceWorkers = "serviceWorker" in navigator
        ? (await navigator.serviceWorker.getRegistrations()).filter((registration) => {
            try { return new URL(registration.scope).pathname.startsWith(BASE_PATH); } catch { return false; }
          }).length : 0;
    } catch { serviceWorkers = 0; }
    try {
      const response = await fetch(BASE_PATH + "/android-offline/offline-catalog.json", { cache: "no-store" });
      if (response.ok) {
        const snapshot = await response.json() as { products?: unknown[] };
        if (Array.isArray(snapshot.products)) catalogueCount = snapshot.products.length;
      }
    } catch { /* The bundled offline catalogue remains usable without a network. */ }
    setStorage({ cacheCount: cacheNames.length, cacheEntries, serviceWorkers, catalogueCount, online: navigator.onLine, checkedAt: new Date().toLocaleTimeString() });
  }, []);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => { void inspectStorage(); });
    const onOnline = () => window.requestAnimationFrame(() => setStorage((current) => current ? { ...current, online: true } : current));
    const onOffline = () => window.requestAnimationFrame(() => setStorage((current) => current ? { ...current, online: false } : current));
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [inspectStorage]);

  const chooseLanguage = (choice: LanguageChoice) => {
    if (choice === "device") {
      setLang(navigator.language.toLowerCase().startsWith("hi") ? "hi" : "en");
      try { window.localStorage.setItem("hr-language-mode", "device"); } catch { /* Current session preference remains active. */ }
    } else {
      setLang(choice);
      try { window.localStorage.setItem("hr-language-mode", "manual"); } catch { /* Current session preference remains active. */ }
    }
    setLanguageChoice(choice);
  };

  const toggleReducedMotion = (enabled: boolean) => {
    setReducedMotion(enabled);
    document.documentElement.dataset.reducedMotion = String(enabled);
    try { window.localStorage.setItem("hr-reduced-motion", String(enabled)); } catch { /* Keep the current-session preference. */ }
    notifyReducedMotionPreferenceChanged();
  };

  const refreshNow = async () => {
    setBusy(true);
    setRefreshMessage("");
    if (!navigator.onLine) {
      setRefreshMessage(copy(lang, "Reconnect to the internet before refreshing. Your current offline catalogue has been left intact.", "रीफ़्रेश करने से पहले इंटरनेट से जुड़ें। आपका मौजूदा ऑफ़लाइन कैटलॉग सुरक्षित रखा गया है।"));
      setBusy(false);
      return;
    }
    try {
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.filter((registration) => {
          try { return new URL(registration.scope).pathname.startsWith(BASE_PATH); } catch { return false; }
        }).map((registration) => registration.update().catch(() => undefined)));
      }
      if ("caches" in window) {
        const names = await window.caches.keys();
        await Promise.all(names.filter((name) => /hariram|hari-ram-awpl-store/i.test(name)).map((name) => window.caches.delete(name)));
      }
      await fetch(BASE_PATH + "/app-version.json?refresh=" + Date.now(), { cache: "no-store" }).catch(() => undefined);
      window.location.replace(window.location.pathname + "?refresh=" + Date.now());
    } catch {
      setRefreshMessage(copy(lang, "Refresh could not complete. Reload the page or use the manual cache instructions below.", "रीफ़्रेश पूरा नहीं हो सका। पृष्ठ दोबारा खोलें या नीचे दिए निर्देश अपनाएँ।"));
      setBusy(false);
    }
  };

  const q = search.trim().toLowerCase();
  const visible = {
    account: !q || "account google oauth sign in sign out session profile wishlist".includes(q),
    orders: !q || "orders enquiries order requests enquiry history".includes(q),
    help: !q || "help faq support questions feedback report issue".includes(q),
    language: !q || "app language language english hindi device locale".includes(q),
    appearance: !q || "appearance accessibility botanical reduced motion animations palette".includes(q),
    storage: !q || "storage offline catalog catalogue cache service worker refresh clear cache".includes(q),
    legal: !q || "legal terms privacy licenses policy disclaimer".includes(q),
    app: !q || "app info version commit apk sha256 release build".includes(q),
  };
  const anyVisible = Object.values(visible).some(Boolean);
  const card = "rounded-[24px] border border-[#C69B3C]/20 bg-[#1A2E22]/80 p-5 shadow-[0_16px_38px_rgba(0,0,0,.18)] backdrop-blur-xl sm:p-6";
  const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#C69B3C]/35 bg-[#FAF8F5]/[0.07] px-4 text-xs font-extrabold text-[#FAF8F5] transition-colors hover:bg-[#FAF8F5]/[0.12] disabled:opacity-60";
  const heading = "text-sm font-black text-[#FAF8F5]";
  const label = "text-xs font-bold text-[#FAF8F5]/85";
  const helper = "mt-1 text-xs leading-5 text-[#FAF8F5]/60";

  return <main className="mx-auto min-h-[70vh] max-w-4xl px-4 pb-28 pt-8 sm:px-6">
    <header className="mb-6">
      <p className="text-[10px] font-black uppercase tracking-[.22em] text-[#C69B3C]">{copy(lang, "ACCOUNT & APP", "खाता और ऐप")}</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-[#FAF8F5] sm:text-4xl">{copy(lang, "Settings & App Info", "सेटिंग्स और ऐप जानकारी")}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#FAF8F5]/65">{copy(lang, "Manage your account, language, accessibility, offline storage and legal information in one place.", "खाते, भाषा, सुगम्यता, ऑफ़लाइन स्टोरेज और कानूनी जानकारी एक जगह प्रबंधित करें।")}</p>
    </header>

    <label className="mb-5 flex min-h-12 items-center gap-3 rounded-2xl border border-[#C69B3C]/25 bg-[#1A2E22]/85 px-4">
      <Search size={17} className="shrink-0 text-[#C69B3C]" aria-hidden="true" />
      <span className="sr-only">{copy(lang, "Search settings", "सेटिंग्स खोजें")}</span>
      <input data-testid="settings-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)}
        placeholder={copy(lang, "Search settings (account, language, motion, cache, legal…)", "सेटिंग्स खोजें (खाता, भाषा, मोशन, कैश, कानूनी…)")}
        className="min-w-0 flex-1 bg-transparent text-sm text-[#FAF8F5] outline-none placeholder:text-[#FAF8F5]/35" />
    </label>
    {!anyVisible && <p role="status" className="rounded-2xl border border-white/10 p-5 text-sm text-[#FAF8F5]/65">{copy(lang, "No settings match this search.", "इस खोज से कोई सेटिंग नहीं मिली।")}</p>}

    <div className="space-y-4">
      {visible.account && <section className={card} data-testid="settings-account">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/10 text-[#C69B3C]"><UserRound size={18} /></span><div><h2 className={heading}>{copy(lang, "Account", "खाता")}</h2><p className={helper}>{copy(lang, "Google OAuth connection and account session.", "Google OAuth कनेक्शन और खाता सत्र।")}</p></div></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/10 p-3">
          <div><p className={label}>{copy(lang, "Google sign-in", "Google साइन-इन")}</p><p className={helper}>
            {!authReady ? copy(lang, "Checking account status…", "खाते की स्थिति जाँची जा रही है…")
              : googleConnected ? copy(lang, "Connected to this account", "इस खाते से जुड़ा हुआ")
              : user ? copy(lang, "Signed in with another provider", "दूसरे प्रदाता से साइन इन")
              : copy(lang, "Not connected", "कनेक्ट नहीं है")}
          </p></div>
          {user ? <span className="rounded-full border border-[#C69B3C]/35 bg-[#C69B3C]/10 px-3 py-1.5 text-[10px] font-black text-[#FAF8F5]">{googleConnected ? "Google" : copy(lang, "Other provider", "अन्य प्रदाता")}</span>
            : <button type="button" className={action} disabled={!authReady || busy} onClick={() => {
                setBusy(true); setAuthMessage("");
                void startGoogleOAuth().catch(() => setAuthMessage(copy(lang, "Google sign-in could not start. Check your connection and try again.", "Google साइन-इन शुरू नहीं हो सका। कनेक्शन जाँचकर फिर प्रयास करें।")))
                  .finally(() => setBusy(false));
              }}>{busy ? <LoaderCircle size={15} className="animate-spin" /> : <ExternalLink size={15} />}{copy(lang, "Sign in with Google", "Google से साइन इन करें")}</button>}
        </div>
        {user && <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className={label}>{copy(lang, "Signed-in account", "साइन-इन खाता")}</p><p className="mt-1 max-w-full truncate text-xs text-[#FAF8F5]/60">{user.email ?? copy(lang, "Account connected", "खाता जुड़ा हुआ है")}</p></div>
          <button type="button" className={action} disabled={busy} onClick={() => {
            setBusy(true); setAuthMessage("");
            void signOut().then(() => setAuthMessage(copy(lang, "You have been signed out.", "आप साइन आउट हो गए हैं।")))
              .catch(() => setAuthMessage(copy(lang, "Sign-out failed. Try again.", "साइन आउट नहीं हो सका। फिर प्रयास करें।")))
              .finally(() => setBusy(false));
          }}><LogOut size={15} />{copy(lang, "Sign out", "साइन आउट")}</button></div>}
        {authMessage && <p role="status" className="mt-3 text-xs text-[#C69B3C]">{authMessage}</p>}
      </section>}

      {visible.orders && <section className={card} data-testid="settings-orders">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/10 text-[#C69B3C]"><ShoppingCart size={18} /></span><div><h2 className={heading}>{copy(lang, "Orders & Enquiries", "ऑर्डर और पूछताछ")}</h2><p className={helper}>{copy(lang, "Review orders, product enquiries and saved items.", "ऑर्डर, उत्पाद पूछताछ और सहेजे गए आइटम देखें।")}</p></div></div>
        <nav className="mt-4 grid gap-2 sm:grid-cols-3" aria-label={copy(lang, "Orders and enquiries", "ऑर्डर और पूछताछ")}>
          <Link href="/orders/" className={action}>{copy(lang, "My orders", "मेरे ऑर्डर")}<ChevronRight size={14} /></Link>
          <Link href="/orders/?tab=enquiries" className={action}>{copy(lang, "Enquiries", "पूछताछ")}<ChevronRight size={14} /></Link>
          <Link href="/wishlist/" className={action}>{copy(lang, "Wishlist", "इच्छा-सूची")}<ChevronRight size={14} /></Link>
        </nav>
      </section>}

      {visible.help && <section className={card} data-testid="settings-help-faq">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/10 text-[#C69B3C]"><CircleHelp size={18} /></span><div><h2 className={heading}>{copy(lang, "Help & FAQ", "सहायता और सामान्य प्रश्न")}</h2><p className={helper}>{copy(lang, "Browse common topics or prepare a private issue report on your device.", "सामान्य विषय देखें या डिवाइस पर निजी समस्या रिपोर्ट तैयार करें।")}</p></div></div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-black/10 p-3"><p className={label}>{copy(lang, "Account access", "खाता पहुँच")}</p><p className={helper}>{copy(lang, "Google sign-in and account controls are grouped above.", "Google साइन-इन और खाता नियंत्रण ऊपर दिए गए हैं।")}</p></div>
          <div className="rounded-xl border border-white/10 bg-black/10 p-3"><p className={label}>{copy(lang, "Catalogue & MRP", "कैटलॉग और एमआरपी")}</p><p className={helper}>{copy(lang, "Check the published pack label and confirm details before ordering.", "ऑर्डर से पहले प्रकाशित पैक लेबल और विवरण की पुष्टि करें।")}</p></div>
        </div>
        <Link href="/help/#faq" className="mt-3 inline-flex min-h-11 items-center gap-2 text-xs font-bold text-[#C69B3C]">{copy(lang, "Open Help Center & Report Issue", "सहायता केंद्र और समस्या रिपोर्ट खोलें")}<ChevronRight size={14} /></Link>
      </section>}

      {visible.language && <section className={card} data-testid="settings-language">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/10 text-[#C69B3C]"><Languages size={18} /></span><div><h2 className={heading}>{copy(lang, "App Language", "ऐप भाषा")}</h2><p className={helper}>{copy(lang, "Choose English, Hindi or follow your device language.", "अंग्रेज़ी, हिंदी चुनें या डिवाइस की भाषा अपनाएँ।")}</p></div></div>
        <label className="mt-4 block max-w-sm"><span className={label}>{copy(lang, "Language preference", "भाषा प्राथमिकता")}</span>
          <select data-testid="settings-language-select" aria-label={copy(lang, "App language", "ऐप भाषा")} value={languageChoice} onChange={(event) => chooseLanguage(event.target.value as LanguageChoice)}
            className="mt-2 min-h-12 w-full rounded-xl border border-[#C69B3C]/30 bg-[#1A2E22] px-3 text-sm text-[#FAF8F5]">
            <option value="en">English</option><option value="hi">हिंदी</option><option value="device">{copy(lang, "Use device language", "डिवाइस की भाषा")}</option>
          </select>
        </label>
      </section>}

      {visible.appearance && <section className={card} data-testid="settings-appearance">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/10 text-[#C69B3C]"><Palette size={18} /></span><div><h2 className={heading}>{copy(lang, "Appearance & Accessibility", "रूप और सुगम्यता")}</h2><p className={helper}>{copy(lang, "Botanical brand palette and motion preferences.", "बॉटनिकल ब्रांड रंग और मोशन प्राथमिकताएँ।")}</p></div></div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { name: "Botanical emerald", color: "#0D4C3C", hi: "बॉटनिकल एमराल्ड" },
            { name: "Warm ivory", color: "#FAF8F5", hi: "वॉर्म आइवरी" },
            { name: "Forest ink", color: "#1A2E22", hi: "फॉरेस्ट इंक" },
            { name: "Burnished gold", color: "#C69B3C", hi: "बर्निश्ड गोल्ड" },
          ].map((token) => <div key={token.name} className="flex min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-black/10 p-2"><span aria-hidden="true" className="h-8 w-8 shrink-0 rounded-lg border border-white/20" style={{ backgroundColor: token.color }} /><span className="min-w-0"><span className="block truncate text-[10px] font-bold text-[#FAF8F5]/80">{copy(lang, token.name, token.hi)}</span><span className="text-[9px] text-[#FAF8F5]/45">{token.color}</span></span></div>)}
        </div>
        <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/10 p-3">
          <div><p className={label}>{copy(lang, "Reduced motion", "कम मोशन")}</p><p className={helper}>{copy(lang, "Reduce interface transitions and animated movement.", "इंटरफ़ेस ट्रांज़िशन और चलती एनिमेशन कम करें।")}</p></div>
          <button type="button" role="switch" aria-label={copy(lang, "Reduced motion", "कम मोशन")} aria-checked={reducedMotion} data-testid="reduced-motion-switch" onClick={() => {
            const next = !reducedMotion; setReducedMotion(next); document.documentElement.dataset.reducedMotion = String(next);
            try { window.localStorage.setItem("hr-reduced-motion", String(next)); } catch { /* Current-session setting remains active. */ }
          }} className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${reducedMotion ? "border-[#C69B3C] bg-[#C69B3C]" : "border-white/25 bg-white/10"}`}>
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#FAF8F5] transition-transform ${reducedMotion ? "translate-x-6" : "translate-x-0.5"}`} />
          </button>
        </div>
      </section>}

      {visible.storage && <section className={card} data-testid="settings-storage">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/10 text-[#C69B3C]"><SlidersHorizontal size={18} /></span><div><h2 className={heading}>{copy(lang, "Storage & Offline Catalog", "स्टोरेज और ऑफ़लाइन कैटलॉग")}</h2><p className={helper}>{copy(lang, "Inspect this browser's app cache and bundled catalogue availability.", "इस ब्राउज़र का ऐप कैश और बंडल कैटलॉग उपलब्धता देखें।")}</p></div></div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-white/10 bg-black/10 p-3"><p className="text-[10px] text-[#FAF8F5]/55">{copy(lang, "Connection", "कनेक्शन")}</p><p className="mt-1 flex items-center gap-1.5 text-xs font-black text-[#FAF8F5]">{storage?.online ? <Wifi size={14} /> : <WifiOff size={14} />}{storage ? (storage.online ? copy(lang, "Online", "ऑनलाइन") : copy(lang, "Offline", "ऑफ़लाइन")) : "…"}</p></div>
          <div className="rounded-xl border border-white/10 bg-black/10 p-3"><p className="text-[10px] text-[#FAF8F5]/55">{copy(lang, "App cache", "ऐप कैश")}</p><p className="mt-1 text-xs font-black text-[#FAF8F5]">{storage ? `${storage.cacheCount} · ${storage.cacheEntries} ${copy(lang, "items", "आइटम")}` : "…"}</p></div>
          <div className="rounded-xl border border-white/10 bg-black/10 p-3"><p className="text-[10px] text-[#FAF8F5]/55">{copy(lang, "Service workers", "सर्विस वर्कर")}</p><p className="mt-1 text-xs font-black text-[#FAF8F5]">{storage?.serviceWorkers ?? "…"}</p></div>
          <div className="rounded-xl border border-white/10 bg-black/10 p-3"><p className="text-[10px] text-[#FAF8F5]/55">{copy(lang, "Offline products", "ऑफ़लाइन उत्पाद")}</p><p className="mt-1 text-xs font-black text-[#FAF8F5]">{storage?.catalogueCount ?? "—"}</p></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className={action} data-testid="settings-refresh-now" disabled={busy} onClick={() => void refreshNow()}>{busy ? <LoaderCircle size={15} className="animate-spin" /> : <RefreshCw size={15} />}{copy(lang, "Refresh Now", "अभी रीफ़्रेश करें")}</button>
          <button type="button" className={action} onClick={() => void inspectStorage()}>{copy(lang, "Recheck status", "स्थिति फिर जाँचें")}</button>
          <a href={BASE_PATH + "/android-offline/offline.html"} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-bold text-[#C69B3C]">{copy(lang, "Open offline catalog", "ऑफ़लाइन कैटलॉग खोलें")}<ExternalLink size={13} /></a>
        </div>
        {refreshMessage && <p role="status" className="mt-3 text-xs text-[#C69B3C]">{refreshMessage}</p>}
        {storage?.checkedAt && <p className="mt-3 text-[10px] text-[#FAF8F5]/40">{copy(lang, "Last checked", "अंतिम जाँच")}: {storage.checkedAt}</p>}
        <details className="mt-4 rounded-xl border border-white/10 bg-black/10 p-3"><summary className="cursor-pointer text-xs font-bold text-[#FAF8F5]/80">{copy(lang, "How to clear browser cache manually", "ब्राउज़र कैश मैन्युअल रूप से कैसे साफ़ करें")}</summary>
          <div className="mt-3 space-y-2 text-xs leading-5 text-[#FAF8F5]/60"><p>{copy(lang, "Android Chrome: open this page's site settings, choose Storage, then Clear data. iPhone Safari: Settings → Apps → Safari → Advanced → Website Data, then remove this site's entry.", "Android Chrome: इस पेज की Site settings खोलें, Storage चुनें और Clear data दबाएँ। iPhone Safari: Settings → Apps → Safari → Advanced → Website Data में इस साइट की एंट्री हटाएँ।")}</p><p className="font-semibold text-[#C69B3C]">{copy(lang, "Clearing all site data can also remove your saved cart, wishlist and local profile details. Refresh Now targets only this app's caches.", "सारा साइट डेटा हटाने से सहेजी गई कार्ट, इच्छा-सूची और स्थानीय प्रोफ़ाइल विवरण भी हट सकते हैं। अभी रीफ़्रेश करें केवल ऐप कैश को लक्षित करता है।")}</p></div>
        </details>
      </section>}

      {visible.legal && <section className={card} data-testid="settings-legal">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/10 text-[#C69B3C]"><ShieldCheck size={18} /></span><div><h2 className={heading}>{copy(lang, "Legal & Privacy", "कानूनी जानकारी और गोपनीयता")}</h2><p className={helper}>{copy(lang, "Terms, privacy notice and third-party licence information.", "उपयोग शर्तें, गोपनीयता सूचना और तृतीय-पक्ष लाइसेंस जानकारी।")}</p></div></div>
        <nav className="mt-4 grid gap-2 sm:grid-cols-2" aria-label={copy(lang, "Help and legal pages", "सहायता और कानूनी पृष्ठ")}>
          {[
            { href: "/terms/", label: copy(lang, "Terms of Use", "उपयोग की शर्तें"), Icon: FileText },
            { href: "/privacy/", label: copy(lang, "Privacy Policy", "गोपनीयता नीति"), Icon: ShieldCheck },
            { href: "/licenses/", label: copy(lang, "Third-Party Licenses", "तृतीय-पक्ष लाइसेंस"), Icon: BookOpen },
          ].map(({ href, label: itemLabel, Icon }) => <Link key={href} href={href} className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-black/10 px-3 text-xs font-bold text-[#FAF8F5]/85 hover:border-[#C69B3C]/35"><Icon size={15} className="text-[#C69B3C]" /><span className="flex-1">{itemLabel}</span><ChevronRight size={14} /></Link>)}
        </nav>
      </section>}

      {visible.app && <section className={card} data-testid="settings-app-info">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/10 text-[#C69B3C]"><Smartphone size={18} /></span><div><h2 className={heading}>{copy(lang, "App Info", "ऐप जानकारी")}</h2><p className={helper}>{copy(lang, "Build identity and the published Android package checksum.", "बिल्ड पहचान और प्रकाशित Android पैकेज का चेकसम।")}</p></div></div>
        <dl className="mt-4 space-y-3 rounded-xl border border-white/10 bg-black/10 p-3">
          <div className="flex flex-wrap justify-between gap-2"><dt className="text-xs text-[#FAF8F5]/55">{copy(lang, "Version", "संस्करण")}</dt><dd className="text-xs font-black text-[#FAF8F5]">{WEB_BUNDLE_VERSION}</dd></div>
          <div><dt className="text-xs text-[#FAF8F5]/55">{copy(lang, "Build commit", "बिल्ड कमिट")}</dt><dd className="mt-1 break-all font-mono text-[10px] text-[#FAF8F5]/85" data-testid="settings-build-commit">{BUILD_COMMIT}</dd></div>
          <div><dt className="text-xs text-[#FAF8F5]/55">APK SHA-256</dt><dd className="mt-1 break-all font-mono text-[10px] text-[#FAF8F5]/85" data-testid="settings-apk-sha">{digestState === "loading" ? copy(lang, "Checking latest release…", "नवीनतम रिलीज़ जाँची जा रही है…") : digestState === "ready" ? apkDigest : copy(lang, "Unavailable offline or no verified release digest.", "ऑफ़लाइन या सत्यापित रिलीज़ डाइजेस्ट उपलब्ध नहीं है।")}</dd></div>
        </dl>
        <a href="https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-10 items-center gap-2 text-xs font-bold text-[#C69B3C]">{copy(lang, "View latest Android release", "नवीनतम Android रिलीज़ देखें")}<ExternalLink size={13} /></a>
      </section>}
    </div>
    <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5"><Link href="/" className="text-xs font-bold text-[#FAF8F5]/60 hover:text-[#FAF8F5]">{copy(lang, "Back to catalog", "कैटलॉग पर वापस जाएँ")}</Link><span className="text-[10px] text-[#FAF8F5]/35">{copy(lang, "Preferences stay on this device", "प्राथमिकताएँ इसी डिवाइस पर रहती हैं")}</span></footer>
  </main>;
}
