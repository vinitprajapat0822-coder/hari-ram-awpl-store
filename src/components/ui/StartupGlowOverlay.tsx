"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLanguage } from "@/i18n/useLanguage";

const SESSION_KEY = "hari-ram-startup-glow-seen-v1";

export default function StartupGlowOverlay() {
  const [visible, setVisible] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === "1") return;
      window.sessionStorage.setItem(SESSION_KEY, "1");
      let timer: number | undefined;
      const frame = window.requestAnimationFrame(() => {
        setVisible(true);
        timer = window.setTimeout(() => setVisible(false), 1200);
      });
      return () => {
        window.cancelAnimationFrame(frame);
        if (timer !== undefined) window.clearTimeout(timer);
      };
    } catch {
      return;
    }
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          aria-label={t("close")}
          data-testid="startup-glow-overlay"
          className="startup-glow-overlay fixed inset-0 z-[130] grid place-items-center overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          onClick={() => setVisible(false)}
        >
          <motion.span
            className="startup-glow-orb"
            initial={{ opacity: 0, scale: 0.72, y: 14 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.72, 1.04, 1, 1.12], y: [14, 0, 0, -8] }}
            transition={{ duration: 1.15, ease: "easeInOut" }}
          />
          <motion.span
            className="relative z-10 text-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: [0, 1, 1, 0], y: [8, 0, 0, -5] }}
            transition={{ duration: 1.15, ease: "easeInOut" }}
          >
            <span className="block text-xs font-bold uppercase tracking-[0.32em] text-cyan-100/80">Morphe Color</span>
            <span className="mt-2 block text-2xl font-black tracking-tight text-white sm:text-4xl">{t("startupWelcome")}</span>
          </motion.span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
