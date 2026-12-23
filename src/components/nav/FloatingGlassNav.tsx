"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Package, ShoppingCart } from "lucide-react";
import { useStore } from "@/store/useStore";
import { useLanguage } from "@/i18n/useLanguage";

const tabs = [
  { href: "/", key: "navHome" as const, icon: Home, testId: "glass-nav-home" },
  { href: "/products", key: "navProducts" as const, icon: LayoutGrid, testId: "glass-nav-products" },
  { href: "/orders/", key: "navOrders" as const, icon: Package, testId: "glass-nav-orders" },
  { href: "/cart/", key: "navCart" as const, icon: ShoppingCart, testId: "glass-nav-cart" },
];

export default function FloatingGlassNav() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const cartCount = useStore((state) => state.getCartCount());

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[70] px-4 md:hidden">
      <nav aria-label={t("navProducts")} data-testid="floating-glass-nav" className="floating-glass-nav pointer-events-auto mx-auto grid w-full max-w-[380px] grid-cols-4 items-center gap-1 rounded-full border border-white/15 px-2 py-2 backdrop-blur-xl">
        {tabs.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href.replace(/\/$/, ""));
          const Icon = tab.icon;
          return (
            <Link key={tab.href} href={tab.href} prefetch={false} data-testid={tab.testId} aria-current={active ? "page" : undefined} className="relative z-0 flex min-w-0 flex-col items-center justify-center gap-1 rounded-full px-1 py-2 text-[10px] font-bold text-white/65 transition-colors hover:text-white">
              {active && <motion.span layoutId="activeNavPill" className="absolute inset-0 -z-10 rounded-full border border-white/20 bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,.22)]" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <span className="relative">
                <Icon size={18} strokeWidth={active ? 2.4 : 1.8} aria-hidden="true" />
                {tab.href.startsWith("/cart") && cartCount > 0 && <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-cyan-100 px-1 text-center text-[9px] font-black text-slate-950">{cartCount > 99 ? "99+" : cartCount}</span>}
              </span>
              <span className="truncate">{t(tab.key)}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
