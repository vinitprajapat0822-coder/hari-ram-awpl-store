"use client";

import { useEffect, useState } from "react";

export default function StartupGlowOverlay() {
  // Server-render the splash so it is present on the first paint. The inline
  // session gate in the root document hides this markup for repeat visits
  // before the browser paints, without waiting for client hydration.
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const shouldShow = (window as Window & { __hariramShowStartupSplash?: boolean }).__hariramShowStartupSplash === true;
    if (!shouldShow) {
      const hideTimer = window.setTimeout(() => setVisible(false), 0);
      return () => window.clearTimeout(hideTimer);
    }
    const timer = window.setTimeout(() => setVisible(false), 1200);
    return () => window.clearTimeout(timer);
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
