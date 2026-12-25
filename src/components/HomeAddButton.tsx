"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Check, Plus } from "lucide-react";
import type { Product } from "@/data/products";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { useLanguage } from "@/i18n/useLanguage";
import { useStore } from "@/store/useStore";

type Props = { product: Product; compact?: boolean };

export default function HomeAddButton({ product, compact = false }: Props) {
  const { lang, t } = useLanguage();
  const { user, authReady, openAuthGate } = useAuthGate();
  const inCart = useStore((state) => state.cart.some((item) => item.product.id === product.id));
  const [added, setAdded] = useState(false);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const productName = lang === "hi" && product.nameHi ? product.nameHi : product.name;
  const canOrder = product.status === "VERIFIED" && Number.isFinite(product.mrp) && product.mrp > 0;

  useEffect(() => () => {
    if (resetTimer.current) clearTimeout(resetTimer.current);
  }, []);

  const handleAdd = () => {
    if (!authReady || !canOrder) return;
    if (!user) {
      openAuthGate("checkout");
      return;
    }
    useStore.getState().addToCart(product);
    setAdded(true);
    if (resetTimer.current) clearTimeout(resetTimer.current);
    resetTimer.current = setTimeout(() => setAdded(false), 900);
  };

  const accessibleLabel = !canOrder
    ? t("priceReviewRequired") + " — " + productName
    : (added ? t("addedToCart") : inCart ? t("addAnother") : t("addToCart")) + " — " + productName;

  return (
    <motion.button
      type="button"
      whileTap={canOrder && authReady ? { scale: 0.96 } : undefined}
      transition={{ duration: 0.12 }}
      onClick={handleAdd}
      disabled={!authReady || !canOrder}
      aria-label={accessibleLabel}
      className={
        "home-add-button inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-extrabold disabled:cursor-not-allowed disabled:opacity-50 " +
        (compact ? "home-add-button--compact" : "")
      }
    >
      {added ? <Check size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
      <span>{canOrder ? t("homeAdd") : t("priceReviewRequired")}</span>
    </motion.button>
  );
}
