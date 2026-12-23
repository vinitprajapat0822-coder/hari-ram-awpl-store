"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { products } from "@/data/products";
import { useStore } from "@/store/useStore";
import type { OrderRecord } from "@/types/order";
import { useLanguage } from "@/i18n/useLanguage";

type Props = { order: OrderRecord };

export default function QuickReorderBar({ order }: Props) {
  const { t } = useLanguage();
  const [feedback, setFeedback] = useState("");
  const addToCart = useStore((state) => state.addToCart);
  const updateQuantity = useStore((state) => state.updateQuantity);

  const restoreAvailableItems = () => {
    let addedCount = 0;
    let skippedCount = 0;
    for (const item of order.order_items ?? []) {
      const product = products.find((candidate) =>
        candidate.id === item.product_id
        && candidate.status === "VERIFIED"
        && Number.isFinite(candidate.mrp)
        && candidate.mrp > 0,
      );
      if (!product || !Number.isFinite(item.qty) || item.qty < 1) {
        skippedCount += 1;
        continue;
      }
      const quantity = Math.min(99, Math.floor(item.qty));
      const existing = useStore.getState().cart.find((entry) => entry.product.id === product.id);
      if (existing) {
        updateQuantity(product.id, Math.min(99, existing.quantity + quantity));
      } else {
        addToCart(product);
        useStore.getState().updateQuantity(product.id, quantity);
      }
      addedCount += 1;
    }

    if (addedCount === 0) {
      setFeedback(t("quickReorderNoItems"));
    } else if (skippedCount > 0) {
      setFeedback(t("quickReorderSomeSkipped"));
    } else {
      setFeedback(t("quickReorderAdded"));
    }
  };

  return (
    <div data-testid="quick-reorder-bar" className="rounded-xl border border-amber-100/20 bg-amber-100/[0.05] p-3 sm:p-4">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-white">{t("quickReorderTitle")}</p>
          <p className="mt-1 text-[10px] leading-5 text-white/65">{t("quickReorderHelp")}</p>
        </div>
        <button type="button" data-testid="quick-reorder-button" onClick={restoreAvailableItems} className="focus-visible:amber inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-100/25 bg-amber-100/10 px-4 text-xs font-extrabold text-amber-50 hover:bg-amber-100/15">
          <ShoppingBag size={15} aria-hidden="true" />{t("quickReorderButton")}
        </button>
      </div>
      {feedback && <p role="status" data-testid="quick-reorder-feedback" className="mt-2 text-xs leading-5 text-teal-100">{feedback}</p>}
    </div>
  );
}
