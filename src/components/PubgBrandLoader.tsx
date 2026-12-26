"use client";

import { useEffect, useRef, useState } from "react";

type PubgBrandLoaderProps = {
  active: boolean;
  label?: string;
  minDurationMs?: number;
};

export function PubgBrandLoader({
  active,
  label = "Loading...",
  minDurationMs = 500,
}: PubgBrandLoaderProps) {
  const startedAt = useRef<number | null>(null);
  const [completedStart, setCompletedStart] = useState<number | null>(null);

  useEffect(() => {
    if (active) {
      if (startedAt.current === null) startedAt.current = Date.now();
      return;
    }

    const start = startedAt.current;
    if (start === null) return;

    const remaining = Math.max(0, minDurationMs - (Date.now() - start));
    const timer = window.setTimeout(() => {
      if (startedAt.current === start) startedAt.current = null;
      setCompletedStart(start);
    }, remaining);

    return () => window.clearTimeout(timer);
  }, [active, minDurationMs]);

  const visible = active || (startedAt.current !== null && completedStart !== startedAt.current);
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0b0f14]/65 px-4 backdrop-blur-[2px]"
      data-testid="pubg-brand-loader"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-busy="true"
      aria-label={label}
    >
      <div className="relative flex w-56 flex-col items-center gap-3 rounded-2xl border border-cyan-300/25 bg-[#0b0f14]/90 px-5 py-5 text-slate-100 shadow-2xl">
        <div
          aria-hidden="true"
          data-testid="pubg-brand-loader-halo"
          className="hariram-brand-loader__halo pointer-events-none absolute -inset-2 -z-10 rounded-[22px] border border-cyan-200/20 bg-gradient-to-r from-cyan-400/25 via-sky-300/35 to-indigo-400/25 blur-xl"
        />
        <div className="relative flex h-16 w-16 items-center justify-center">
          <div
            aria-hidden="true"
            data-testid="pubg-brand-loader-ring"
            className="hariram-brand-loader__ring absolute inset-0 rounded-full border-2 border-cyan-400/30 border-t-cyan-200"
          />
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900/95 text-xs font-black tracking-[0.12em] text-cyan-100 ring-1 ring-white/15">
            HR
          </div>
        </div>
        <span className="text-xs font-semibold tracking-wide text-slate-100">{label}</span>
      </div>
    </div>
  );
}
