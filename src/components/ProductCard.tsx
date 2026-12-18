"use client";

import Link from "next/link";
import { memo, useState } from "react";
import type { PointerEvent } from "react";
import type { Product } from "@/data/products";
import { useStore } from "@/store/useStore";
import { formatPrice } from "@/lib/utils";
import ProductArtwork from "./ProductArtwork";
import { Check, Heart, Plus } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";

type Props = { product: Product; index?: number };

function ProductCard({ product }: Props) {
  // Keep each product card to one Zustand subscription instead of four.
  // Action functions are read at event time so they do not need subscriptions.
  const cartFlags = useStore((state) =>
    (state.wishlistIds.includes(product.id) ? 1 : 0) |
    (state.cart.some((item) => item.product.id === product.id) ? 2 : 0)
  );
  const isSaved = (cartFlags & 1) !== 0;
  const inCart = (cartFlags & 2) !== 0;
  const [added, setAdded] = useState(false);
  const { lang, t, categoryLabel } = useLanguage();
  const productName = lang === "hi" && product.nameHi ? product.nameHi : product.name;
  const productBrand = lang === "hi" ? product.brandHi : product.brand;
  const productDescription = lang === "hi" && product.descriptionHi ? product.descriptionHi : product.description;
  const canOrder = product.status === "VERIFIED";
  const reviewLabel = product.status === "PRICE_REVIEW_REQUIRED" ? t("priceReviewRequired") : t("productDetailsReview");
  const listedMrp = Number.isFinite(product.mrp) && product.mrp > 0 ? product.mrp : 0;

  const handleAdd = () => {
    if (!canOrder) return;
    useStore.getState().addToCart(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1100);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / Math.max(bounds.width, 1)) * 100;
    const y = ((event.clientY - bounds.top) / Math.max(bounds.height, 1)) * 100;
    event.currentTarget.style.setProperty("--ripple-x", x + "%");
    event.currentTarget.style.setProperty("--ripple-y", y + "%");
  };

  const handleWishlistToggle = () => useStore.getState().toggleWishlist(product.id);

  return (
    <article role="group" aria-label={(lang === "hi" ? "उत्पाद " : "Product ") + productName} className="catalogue-card product-card relative flex h-full min-w-0 flex-col rounded-[22px] p-3 sm:p-4">
      <button type="button" onClick={handleWishlistToggle} aria-pressed={isSaved} aria-label={(isSaved ? t("removeFromWishlist") : t("addToWishlist")) + " — " + productName} title={isSaved ? t("removeFromWishlist") : t("addToWishlist")} className="absolute right-5 top-5 z-20 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition-colors hover:border-rose-200/35 hover:text-rose-200 focus-visible:amber">
        <Heart size={17} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
      </button>
      <Link href={"/product/" + encodeURIComponent(product.id) + "/"} prefetch={false} className="product-card__details block min-w-0 flex-1 rounded-xl focus-visible:amber">
        <div onPointerMove={handlePointerMove}>
          <ProductArtwork product={product} showAttribution={false} />
        </div>
        <div className="flex min-w-0 flex-col px-1 pb-2">
          <p className="mb-2 truncate text-[9px] font-bold uppercase tracking-[0.16em] text-teal-100/85">{categoryLabel(product.category)}</p>
          <h3 className="mb-1 line-clamp-2 min-h-[2.6em] text-[12px] font-bold leading-[1.3] text-white sm:text-sm">{productName}</h3>
          {productBrand && !productName.toLocaleLowerCase().startsWith(productBrand.toLocaleLowerCase()) && <p className="mb-2 truncate text-[10px] font-semibold text-teal-100/80">{productBrand}</p>}
          <p className="line-clamp-2 min-h-[2.7em] text-[11px] leading-relaxed text-slate-200/85">{productDescription || (lang === "hi" ? "उत्पाद विवरण के लिए उत्पाद खोलें।" : "Open product for available details and store confirmation.")}</p>
        </div>
        <div className="mb-3 border-t border-white/[0.075] px-1 pt-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
            {product.status === "PRICE_REVIEW_REQUIRED" ? <p className="text-xs font-bold text-amber-200">{t("priceReviewRequired")}</p> : <span className="price-architecture__selling">{formatPrice(listedMrp, lang)}</span>}
          </div>
          <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.13em] text-white/75">{t("listedMrpOnly")}</p>
        </div>
      </Link>
      <button
        type="button"
        onClick={handleAdd}
        aria-label={canOrder ? (added ? t("addedToCart") : inCart ? t("addAnother") : t("addToCart")) + " — " + productName : reviewLabel}
        disabled={!canOrder}
        className={"product-card__cart-button flex min-h-11 w-full min-w-0 flex-nowrap items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[clamp(10px,2.8vw,12px)] font-extrabold leading-none transition-all active:scale-[0.98] focus-visible:amber sm:px-3 sm:text-xs " + (added || inCart ? "border border-teal-200/25 bg-teal-200/[0.10] text-teal-100" : canOrder ? "btn-cyan" : "cursor-not-allowed border border-white/10 bg-white/[0.045] text-white/75")}
      >
        {canOrder ? (
          <>
            {added ? <Check size={14} className="shrink-0" aria-hidden="true" /> : <Plus size={14} className="shrink-0" aria-hidden="true" />}
            <span className="product-card__cart-label block min-w-0 flex-1 whitespace-nowrap text-center leading-none">
              {added ? t("addedToCart") : inCart ? t("addAnother") : t("addToCart")}
            </span>
          </>
        ) : (
          <span className="product-card__cart-label block min-w-0 flex-1 whitespace-nowrap text-center leading-none">
            {reviewLabel}
          </span>
        )}
      </button>
    </article>
  );
}

export default memo(ProductCard);
