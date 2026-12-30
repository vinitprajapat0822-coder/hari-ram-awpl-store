"use client";

import { useEffect, useRef, type ReactNode, type PointerEvent } from "react";

export default function ProductCard3D({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const boundsRef = useRef<DOMRect | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const device = navigator as Navigator & { deviceMemory?: number };
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const memoryAvailable = typeof device.deviceMemory === "number" && device.deviceMemory >= 4;
    const cpuAvailable = typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency >= 4;
    if (!reducedMotion && finePointer && memoryAvailable && cpuAvailable) {
      container.classList.add("product-card-3d--enabled");
    }
    return () => container.classList.remove("product-card-3d--enabled");
  }, []);

  const handleEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.classList.contains("product-card-3d--enabled") || event.pointerType !== "mouse") return;
    boundsRef.current = event.currentTarget.getBoundingClientRect();
  };

  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    const bounds = boundsRef.current;
    if (!bounds || event.pointerType !== "mouse" || !event.currentTarget.classList.contains("product-card-3d--enabled")) return;
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / Math.max(bounds.width, 1)));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / Math.max(bounds.height, 1)));
    event.currentTarget.style.setProperty("--card-tilt-x", ((0.5 - y) * 4).toFixed(2) + "deg");
    event.currentTarget.style.setProperty("--card-tilt-y", ((x - 0.5) * 4).toFixed(2) + "deg");
    event.currentTarget.style.setProperty("--card-spot-x", (x * 100).toFixed(1) + "%");
    event.currentTarget.style.setProperty("--card-spot-y", (y * 100).toFixed(1) + "%");
  };

  const reset = (event: PointerEvent<HTMLDivElement>) => {
    boundsRef.current = null;
    event.currentTarget.style.setProperty("--card-tilt-x", "0deg");
    event.currentTarget.style.setProperty("--card-tilt-y", "0deg");
  };

  return (
    <div
      ref={containerRef}
      className="product-card-3d"
      onPointerEnter={handleEnter}
      onPointerMove={handleMove}
      onPointerLeave={reset}
    >
      {children}
    </div>
  );
}
