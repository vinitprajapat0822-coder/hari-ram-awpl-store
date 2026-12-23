"use client";

import { useEffect, useState } from "react";

export default function AnimatedMetricValue({ value, formatter }: { value: number; formatter?: (value: number) => string }) {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    let frame = 0;
    let start = 0;
    const duration = 680;
    const tick = (now: number) => {
      if (!start) start = now;
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(Math.round(value * eased));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);
  return <span className="inline-block tabular-nums animate-[metric-enter_.45s_ease-out_both]">{formatter ? formatter(current) : current.toLocaleString("en-IN")}</span>;
}
