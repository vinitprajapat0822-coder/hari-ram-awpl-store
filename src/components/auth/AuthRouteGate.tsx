"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { useLanguage } from "@/i18n/useLanguage";

function isPublicReadOnlyRoute(pathname: string) {
  const route = pathname.replace(/\/+$/, "") || "/";
  return route === "/" || route === "/products" || route.startsWith("/category/") || route.startsWith("/product/") || route === "/login" || route === "/reset-password" || route === "/settings" || route === "/help" || route === "/terms" || route === "/licenses" || route === "/privacy" || route === "/about" || route === "/product-disclaimer";
}

export default function AuthRouteGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authReady, openAuthGate } = useAuthGate();
  const { t } = useLanguage();
  const isPublic = isPublicReadOnlyRoute(pathname);

  useEffect(() => {
    if (authReady && !user && !isPublic) {
      openAuthGate(pathname.startsWith("/orders") ? "tracking" : "protected");
    }
  }, [authReady, user, isPublic, pathname, openAuthGate]);

  if (!isPublic && !user) {
    return (
      <main className="grid min-h-[55vh] place-items-center px-5 py-16">
        <section className="max-w-md rounded-[26px] border border-white/15 bg-slate-950/60 p-6 text-center shadow-2xl backdrop-blur-2xl">
          <h1 className="text-lg font-extrabold text-white">{t("authGateTitle")}</h1>
          <p className="mt-2 text-sm leading-6 text-white/70">{t("authGateBody")}</p>
          <button type="button" onClick={() => openAuthGate(pathname.startsWith("/orders") ? "tracking" : "protected")} className="mt-5 min-h-11 rounded-xl border border-cyan-100/30 bg-cyan-100/10 px-5 text-sm font-bold text-cyan-50">{t("signIn")}</button>
          <button type="button" onClick={() => router.push("/")} className="ml-2 mt-5 min-h-11 rounded-xl border border-white/10 px-4 text-sm font-semibold text-white/70">{t("authBrowseCatalogue")}</button>
        </section>
      </main>
    );
  }

  return <>{children}</>;
}
