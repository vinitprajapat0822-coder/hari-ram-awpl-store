"use client";

import { useMemo, type PointerEvent, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

type Card3DProps = {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
};

export default function Card3D({ children, className = "", disabled = false }: Card3DProps) {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const reduceMotion = useReducedMotion();
  const rotateX = useTransform(pointerY, [-1, 1], [7, -7]);
  const rotateY = useTransform(pointerX, [-1, 1], [-7, 7]);
  const glareLeft = useTransform(pointerX, [-1, 1], ["22%", "78%"]);
  const glareTop = useTransform(pointerY, [-1, 1], ["22%", "78%"]);
  const glareOpacity = useTransform([pointerX, pointerY], ([x, y]) => Math.min(0.22, Math.hypot(Number(x), Number(y)) * 0.11));
  const transformStyle = useMemo(() => ({ transformStyle: "preserve-3d" as const }), []);

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || reduceMotion || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX.set(((event.clientX - rect.left) / rect.width - 0.5) * 2);
    pointerY.set(((event.clientY - rect.top) / rect.height - 0.5) * 2);
  };

  const resetTilt = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  return (
    <div
      className={"relative " + className}
      style={{ perspective: 1000, transformStyle: "preserve-3d" }}
      onPointerMove={onPointerMove}
      onPointerLeave={resetTilt}
    >
      <motion.div
        style={{ ...transformStyle, rotateX: disabled || reduceMotion ? 0 : rotateX, rotateY: disabled || reduceMotion ? 0 : rotateY }}
        whileTap={{ scale: 0.985 }}
        className="relative h-full rounded-[inherit] ring-1 ring-white/15 transform-gpu"
      >
        {children}
        {!disabled && !reduceMotion && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute z-20 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/10 blur-2xl"
            style={{ left: glareLeft, top: glareTop, opacity: glareOpacity }}
          />
        )}
      </motion.div>
    </div>
  );
}
