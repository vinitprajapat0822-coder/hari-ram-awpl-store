"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  BookOpen, ChevronRight, CircleHelp, CircleUserRound, Download, FileText,
  Heart, LogOut, MessageSquareText, Package, Settings, ShieldCheck, UserRound, X,
} from "lucide-react";
import { BUILD_COMMIT, WEB_BUNDLE_VERSION } from "@/lib/app-version";

import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { useLanguage } from "@/i18n/useLanguage";
import { closeAccountSidebar, getAccountSidebarServerSnapshot, getAccountSidebarSnapshot, subscribeAccountSidebar } from "@/components/nav/accountSidebarStore";

export default function AccountSidebarDrawer() {
  const open = useSyncExternalStore(subscribeAccountSidebar, getAccountSidebarSnapshot, getAccountSidebarServerSnapshot);
  const { user, openAuthGate, signOut } = useAuthGate();
  const { t, lang } = useLanguage();
  const hindi = lang === "hi";
  const hasDealerRole = typeof user?.app_metadata?.store_id === "string" && user.app_metadata.store_id.length > 0;
  const text = (en: string, hi: string) => hindi ? hi : en;
  const section = "rounded-[20px] border border-[#C69B3C]/20 bg-[#1A2E22]/65 p-3";
  const sectionTitle = "mb-2 px-2 text-[10px] font-black uppercase tracking-[.16em] text-[#C69B3C]";
  const navLink = "flex min-h-11 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-3 text-xs font-semibold text-[#FAF8F5]/90 transition-colors hover:border-[#C69B3C]/30 hover:bg-white/[0.07]";

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closeAccountSidebar(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => closeAccountSidebar();
  const gated = (reason: "tracking" = "tracking") => { close(); if (!user) openAuthGate(reason); };

  return open ? <>
    <button type="button" aria-label={t("close")} data-testid="account-drawer-backdrop" className="account-sidebar-backdrop fixed inset-0 z-[88] cursor-default bg-slate-950/65 backdrop-blur-[2px]" onClick={close} />
    <aside data-testid="account-sidebar-drawer" role="dialog" aria-modal="true" aria-label={t("accountMenu")} className="account-sidebar-drawer account-sidebar-drawer--enter fixed inset-y-0 left-0 z-[89] flex w-[min(88vw,390px)] flex-col border-r border-[#C69B3C]/25 bg-[#1A2E22]/95 p-4 shadow-[24px_0_80px_rgba(0,0,0,.45)] backdrop-blur-2xl">
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 pb-3">
        <div><p className="text-[9px] font-black uppercase tracking-[.18em] text-[#C69B3C]">HARI RAM AWPL HUB</p><h2 className="mt-1 text-sm font-black text-[#FAF8F5]">{t("accountTitle")}</h2></div>
        <button type="button" onClick={close} aria-label={t("close")} className="grid h-10 w-10 place-items-center rounded-full border border-[#C69B3C]/25 bg-white/[0.06] text-[#FAF8F5]"><X size={17} /></button>
      </header>

      <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pb-3">
        <section className={section} data-testid="drawer-account-section">
          <h3 className={sectionTitle}>{text("Account", "खाता")}</h3>
          <div data-testid="drawer-account-header" className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.045] p-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/10 text-[#C69B3C]"><CircleUserRound size={20} /></span>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-extrabold text-[#FAF8F5]">{user?.email ?? t("accountTitle")}</p><p className="mt-1 text-[9px] font-bold uppercase tracking-wider text-[#FAF8F5]/50">{user ? (hasDealerRole ? t("dealerRole") : t("customerRole")) : t("accountSignIn")}</p></div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {!user && <button type="button" onClick={() => { close(); openAuthGate("protected"); }} className={navLink + " justify-center"}>{t("accountSignIn")}</button>}
            <Link href="/profile/" data-testid="drawer-profile-link" onClick={() => gated()} className={navLink}><UserRound size={15} /><span>{t("navProfile")}</span></Link>
            <Link href="/wishlist/" data-testid="drawer-wishlist-link" onClick={() => gated()} className={navLink}><Heart size={15} /><span>{t("wishlist")}</span></Link>
          </div>
          <Link href="/settings/" data-testid="drawer-settings-link" onClick={close} className={navLink + " mt-2"}><Settings size={15} className="text-[#C69B3C]" /><span className="flex-1">{text("Settings & preferences", "सेटिंग्स और प्राथमिकताएँ")}</span><ChevronRight size={14} /></Link>
        </section>

        <section className={section} data-testid="drawer-orders-section">
          <h3 className={sectionTitle}>{text("Orders & Enquiries", "ऑर्डर और पूछताछ")}</h3>
          <nav className="space-y-2" aria-label={text("Orders and enquiries", "ऑर्डर और पूछताछ")}>
            <Link href="/orders/" data-testid="drawer-orders-link" onClick={() => gated()} className={navLink}><Package size={15} className="text-[#C69B3C]" /><span className="flex-1">{t("myOrdersLabel")}</span><ChevronRight size={14} /></Link>
            <Link href="/orders/?tab=enquiries" data-testid="drawer-enquiries-link" onClick={() => gated()} className={navLink}><MessageSquareText size={15} className="text-[#C69B3C]" /><span className="flex-1">{t("myEnquiriesLabel")}</span><ChevronRight size={14} /></Link>
            {hasDealerRole && <Link href="/store-dashboard/" data-testid="drawer-dealer-dashboard-link" onClick={close} className={navLink}><Package size={15} /><span className="flex-1">{t("storeDashboard")}</span><ChevronRight size={14} /></Link>}
          </nav>
        </section>

        <section className={section} data-testid="drawer-help-section">
          <h3 className={sectionTitle}>{text("Help & FAQ", "सहायता और सामान्य प्रश्न")}</h3>
          <p className="px-2 pb-2 text-[11px] leading-5 text-[#FAF8F5]/60">{text("Find account, catalogue, order and offline-use guidance. Support reports are prepared locally.", "खाता, कैटलॉग, ऑर्डर और ऑफ़लाइन उपयोग की जानकारी देखें। सहायता रिपोर्ट डिवाइस पर तैयार होती है।")}</p>
          <Link href="/help/#faq" data-testid="drawer-help-link" onClick={close} className={navLink}><CircleHelp size={15} className="text-[#C69B3C]" /><span className="flex-1">{text("Help Center & Report Issue", "सहायता केंद्र और समस्या रिपोर्ट")}</span><ChevronRight size={14} /></Link>
          <div className="mt-3 grid gap-2" data-testid="drawer-help-faq-cards">
            <article className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
              <h4 className="text-[11px] font-extrabold text-[#FAF8F5]">{text("When is an order confirmed?", "ऑर्डर की पुष्टि कब होती है?")}</h4>
              <p className="mt-1 text-[10px] leading-5 text-[#FAF8F5]/60">{text("A message or cart is an enquiry, not an accepted order. The store confirms order details before acceptance.", "संदेश या कार्ट पूछताछ है, स्वीकृत ऑर्डर नहीं। स्वीकृति से पहले स्टोर विवरण की पुष्टि करता है।")}</p>
            </article>
            <article className="rounded-xl border border-white/10 bg-white/[0.035] p-3">
              <h4 className="text-[11px] font-extrabold text-[#FAF8F5]">{text("Can I browse offline?", "क्या ऑफ़लाइन कैटलॉग देख सकते हैं?")}</h4>
              <p className="mt-1 text-[10px] leading-5 text-[#FAF8F5]/60">{text("The bundled catalogue can be browsed offline. Sign-in and order actions require a connection.", "बंडल कैटलॉग ऑफ़लाइन देखा जा सकता है। साइन-इन और ऑर्डर के लिए नेटवर्क चाहिए।")}</p>
            </article>
          </div>
        </section>

        <div data-testid="drawer-about-version" className="space-y-3">
        <section className={section} data-testid="drawer-legal-section">
          <h3 className={sectionTitle}>{text("Legal & Privacy", "कानूनी जानकारी और गोपनीयता")}</h3>
          <nav className="space-y-2" aria-label={text("Legal and privacy", "कानूनी जानकारी और गोपनीयता")}>
            <Link href="/about/" data-testid="drawer-about-link" onClick={close} className={navLink}><BookOpen size={15} /><span className="flex-1">{t("footerAbout")}</span><ChevronRight size={14} /></Link>
            <Link href="/privacy/" data-testid="drawer-privacy-link" onClick={close} className={navLink}><ShieldCheck size={15} /><span className="flex-1">{t("footerPrivacy")}</span><ChevronRight size={14} /></Link>
            <Link href="/terms/" data-testid="drawer-terms-link" onClick={close} className={navLink}><FileText size={15} /><span className="flex-1">{text("Terms of Use", "उपयोग की शर्तें")}</span><ChevronRight size={14} /></Link>
            <Link href="/licenses/" data-testid="drawer-licenses-link" onClick={close} className={navLink}><BookOpen size={15} /><span className="flex-1">{text("Third-Party Licenses", "तृतीय-पक्ष लाइसेंस")}</span><ChevronRight size={14} /></Link>
            <Link href="/product-disclaimer/" data-testid="drawer-product-information-link" onClick={close} className={navLink}><BookOpen size={15} /><span className="flex-1">{t("footerProducts")}</span><ChevronRight size={14} /></Link>
          </nav>
        </section>

        <section className={section} data-testid="drawer-app-info-section">
          <h3 className={sectionTitle}>{text("App Info", "ऐप जानकारी")}</h3>
          <p data-testid="drawer-app-version" className="px-2 text-xs font-extrabold text-[#FAF8F5]">{t("appVersionLabel")} {WEB_BUNDLE_VERSION}</p>
          <p data-testid="drawer-build-info" className="mt-1 px-2 text-[10px] text-[#FAF8F5]/55">{t("appBuildLabel")}: {BUILD_COMMIT}</p>
          <a href="https://github.com/vinitprajapat0822-coder/hari-ram-awpl-store/releases/latest" target="_blank" rel="noopener noreferrer" data-testid="drawer-latest-apk-release" className={navLink + " mt-2 justify-center"}><Download size={15} />{t("appLatestRelease")}</a>
        </section>
        </div>
      </div>

      {user && <button type="button" onClick={() => { close(); void signOut(); }} className="mt-3 flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-[#C69B3C]/25 bg-[#C69B3C]/[0.06] text-xs font-extrabold text-[#FAF8F5]"><LogOut size={16} />{t("signOut")}</button>}
    </aside>
  </> : null;
}
