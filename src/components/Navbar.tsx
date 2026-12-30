"use client";

import Link from "next/link";
import { Menu, ShoppingCart } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useLanguage } from "@/i18n/useLanguage";
import { openAccountSidebar } from "@/components/nav/accountSidebarStore";
import HariramBrandMark from "@/components/HariramBrandMark";
import { useHydrated } from "@/hooks/useHydrated";

export default function Navbar() {
  const cartCount = useStore((state) => state.getCartCount());
  const { lang, setLang, t } = useLanguage();
  const hydrated = useHydrated();

  const openAccountDrawer = () => openAccountSidebar();

  return (
    <header className="minimal-glass-header sticky top-0 z-[75] px-3 pt-3 sm:px-5">
      <div className="minimal-glass-header__inner mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-[22px] border border-white/15 px-3 py-2.5 backdrop-blur-2xl sm:px-4">
        <div className="flex min-w-0 items-center justify-start">
          <button
            type="button"
            data-testid="open-account-sidebar"
            disabled={!hydrated}
            aria-busy={!hydrated}
            onClick={openAccountDrawer}
            aria-label={t("accountMenu")}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/12 bg-white/[0.055] text-white/85 transition-colors hover:border-cyan-100/30 hover:bg-white/10"
          >
            <Menu size={21} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <Link href="/" aria-label="HariRam AWPL Hub home" className="flex min-w-0 items-center justify-center gap-2 text-center">
          <HariramBrandMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
          <span className="min-w-0 truncate text-[11px] font-black tracking-[0.04em] text-white sm:text-sm"><span className="hidden sm:inline">HariRam AWPL Hub</span><span className="sm:hidden">HR Wellness</span></span>
        </Link>

        <div className="flex items-center justify-end gap-2">
          <div role="group" aria-label={t("language")} className="language-switcher minimal-glass-language">
            <button type="button" disabled={!hydrated} onClick={() => setLang("en")} aria-pressed={lang === "en"} aria-label={"EN, " + t("switchToEnglish")}>EN</button>
            <button type="button" disabled={!hydrated} onClick={() => setLang("hi")} aria-pressed={lang === "hi"} aria-label={"हिंदी, " + t("switchToHindi")}>हिंदी</button>
          </div>
          <Link
            href="/cart/"
            prefetch={false}
            data-testid="header-cart-link"
            aria-label={t("navCart") + (cartCount > 0 ? " (" + cartCount + ")" : "")}
            className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/12 bg-white/[0.055] text-white/90 transition-colors hover:border-cyan-100/30 hover:bg-white/10"
          >
            <ShoppingCart size={18} aria-hidden="true" />
            {cartCount > 0 && (
              <span data-testid="header-cart-count" className="absolute -right-1 -top-1 grid min-h-4 min-w-4 place-items-center rounded-full bg-cyan-100 px-1 text-[9px] font-black text-slate-950">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
