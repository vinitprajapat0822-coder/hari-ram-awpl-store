"use client";

import { useEffect, useState } from "react";

const SESSION_KEY = "hari-ram-startup-glow-seen-v2";

export default function StartupGlowOverlay() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    let timer = 0;

    try {
      if (window.sessionStorage.getItem(SESSION_KEY) === "1") return;
      frame = window.requestAnimationFrame(() => {
        window.sessionStorage.setItem(SESSION_KEY, "1");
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
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      data-testid="startup-glow-overlay"
      className="startup-glow-overlay startup-glow-overlay--enter pointer-events-none fixed inset-0 z-[130] grid place-items-center overflow-hidden"
    >
      <span className="startup-glow-orb startup-glow-orb--animate" aria-hidden="true" />
      <span className="startup-glow-copy startup-glow-copy__script relative z-10 max-w-[90vw] px-4 text-center text-3xl font-semibold text-white sm:text-5xl">
        HariRam Prajapat AWPL Store
      </span>
    </div>
  );
}
