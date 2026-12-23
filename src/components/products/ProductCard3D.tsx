"use client";

import type { ReactNode, PointerEvent } from "react";

export default function ProductCard3D({ children }: { children: ReactNode }) {
  const handleMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / Math.max(bounds.width, 1);
    const y = (event.clientY - bounds.top) / Math.max(bounds.height, 1);
    event.currentTarget.style.setProperty("--card-tilt-x", ((0.5 - y) * 5).toFixed(2) + "deg");
    event.currentTarget.style.setProperty("--card-tilt-y", ((x - 0.5) * 5).toFixed(2) + "deg");
    event.currentTarget.style.setProperty("--card-spot-x", (x * 100).toFixed(1) + "%");
    event.currentTarget.style.setProperty("--card-spot-y", (y * 100).toFixed(1) + "%");
  };
  const reset = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty("--card-tilt-x", "0deg");
    event.currentTarget.style.setProperty("--card-tilt-y", "0deg");
  };
  return <div className="product-card-3d" onPointerMove={handleMove} onPointerLeave={reset}>{children}</div>;
}
