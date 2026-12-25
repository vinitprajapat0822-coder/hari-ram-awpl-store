"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/i18n/useLanguage";

const SESSION_KEY = "hari-ram-startup-glow-seen-v1";

export default function StartupGlowOverlay() {
  const [visible, setVisible] = useState(false);
  const pathname = usePathname();
  const { t } = useLanguage();

  useEffect(() => {
    if (pathname === "/") { setVisible(false); return; }
    let frame = 0;
    let timer = 0;
    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === "1") return;
      window.sessionStorage.setItem(SESSION_KEY, "1");
      frame = window.requestAnimationFrame(() => {
        setVisible(true);
        timer = window.setTimeout(() => setVisible(false), 1200);
      });
    } catch {
      return;
    }
    return () => {
      window.cancelAnimationFrame(frame);
      if (timer) window.clearTimeout(timer);
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <button
      type="button"
      aria-label={t("close")}
      data-testid="startup-glow-overlay"
      className="startup-glow-overlay startup-glow-overlay--enter fixed inset-0 z-[130] grid place-items-center overflow-hidden"
      onClick={() => setVisible(false)}
    >
      <span className="startup-glow-orb startup-glow-orb--animate" aria-hidden="true" />
      <span className="startup-glow-copy relative z-10 text-center">
        <span className="block text-xs font-bold uppercase tracking-[0.32em] text-cyan-100/80">Morphe Color</span>
        <span className="mt-2 block text-2xl font-black tracking-tight text-white sm:text-4xl">{t("startupWelcome")}</span>
      </span>
    </button>
  );
}
