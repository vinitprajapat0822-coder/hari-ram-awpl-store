"use client";

import { useEffect, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronRight, CircleUserRound, Heart, LogOut, Package, MessageSquareText, X } from "lucide-react";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { useLanguage } from "@/i18n/useLanguage";
import { closeAccountSidebar, getAccountSidebarServerSnapshot, getAccountSidebarSnapshot, subscribeAccountSidebar } from "@/components/nav/accountSidebarStore";

const SupportHelperBot = dynamic(() => import("@/components/support/SupportHelperBot"), {
  ssr: false,
  loading: () => <div className="min-h-24 rounded-[22px] border border-white/10 bg-white/[0.035]" aria-hidden="true" />,
});

export default function AccountSidebarDrawer() {
  const open = useSyncExternalStore(subscribeAccountSidebar, getAccountSidebarSnapshot, getAccountSidebarServerSnapshot);
  const { user, openAuthGate, signOut } = useAuthGate();
  const { t } = useLanguage();
  const hasDealerRole = typeof user?.app_metadata?.store_id === "string" && user.app_metadata.store_id.length > 0;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closeAccountSidebar(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const gated = (reason: "tracking" = "tracking") => {
    closeAccountSidebar();
    if (!user) openAuthGate(reason);
  };

  return (
    <>
      {open && (
        <>
          <button
            type="button"
            aria-label={t("close")}
            data-testid="account-drawer-backdrop"
            className="account-sidebar-backdrop fixed inset-0 z-[88] cursor-default bg-slate-950/65 backdrop-blur-[2px]"
            onClick={() => closeAccountSidebar()}
          />
          <aside
            data-testid="account-sidebar-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={t("accountMenu")}
            className="account-sidebar-drawer account-sidebar-drawer--enter fixed inset-y-0 left-0 z-[89] flex w-[min(88vw,380px)] flex-col border-r border-white/15 p-4 shadow-[24px_0_80px_rgba(0,0,0,.45)] backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-black text-white">{t("accountTitle")}</span>
              <button type="button" onClick={() => closeAccountSidebar()} aria-label={t("close")} className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white"><X size={17} /></button>
            </div>

            <section data-testid="drawer-account-header" className="mt-5 rounded-[22px] border border-white/15 bg-white/[0.07] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,.15)]">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-cyan-100/25 bg-cyan-100/10 text-cyan-50"><CircleUserRound size={21} /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-white">{user?.email ?? t("accountTitle")}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-cyan-100/75">{user ? (hasDealerRole ? t("dealerRole") : t("customerRole")) : t("accountSignIn")}</p>
                </div>
              </div>
              {!user && <button type="button" onClick={() => { closeAccountSidebar(); openAuthGate("protected"); }} className="mt-3 min-h-11 w-full rounded-xl border border-cyan-100/25 bg-cyan-100/10 px-3 text-xs font-extrabold text-cyan-50">{t("accountSignIn")}</button>}
            </section>

            <nav aria-label={t("accountMenu")} className="mt-4 space-y-2">
              <Link href="/wishlist/" data-testid="drawer-wishlist-link" onClick={() => gated()} className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-white/90">
                <Heart size={17} className="text-fuchsia-100" /> <span className="flex-1">{t("wishlist")}</span><ChevronRight size={15} />
              </Link>
              <Link href="/orders/" data-testid="drawer-orders-link" onClick={() => gated()} className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-white/90">
                <Package size={17} className="text-cyan-100" /> <span className="flex-1">{t("myOrdersLabel")}</span><ChevronRight size={15} />
              </Link>
              <Link href="/orders/?tab=enquiries" data-testid="drawer-enquiries-link" onClick={() => gated()} className="flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-white/90">
                <MessageSquareText size={17} className="text-violet-100" /> <span className="flex-1">{t("myEnquiriesLabel")}</span><ChevronRight size={15} />
              </Link>
              {hasDealerRole && <Link href="/store-dashboard/" data-testid="drawer-dealer-dashboard-link" onClick={() => closeAccountSidebar()} className="flex min-h-12 items-center gap-3 rounded-xl border border-cyan-100/20 bg-cyan-100/[0.07] px-3 text-sm font-semibold text-cyan-50"><Package size={17} /><span className="flex-1">{t("storeDashboard")}</span><ChevronRight size={15} /></Link>}
            </nav>

            <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
              <SupportHelperBot />
            </div>
            {user && (
              <button type="button" onClick={() => { closeAccountSidebar(); void signOut(); }} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-rose-200/20 bg-rose-200/[0.06] text-xs font-extrabold text-rose-100">
                <LogOut size={16} /> {t("signOut")}
              </button>
            )}
          </aside>
        </>
      )}
    </>
  );
}
