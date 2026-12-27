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
import ProductCard3D from "@/components/products/ProductCard3D";
import { useAuthGate } from "@/components/auth/AuthGateProvider";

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
  const { user: authUser, authReady, openAuthGate } = useAuthGate();
  const productName = lang === "hi" && product.nameHi ? product.nameHi : product.name;
  const productDescription = lang === "hi" && product.descriptionHi ? product.descriptionHi : product.description;
  const canOrder = product.status === "VERIFIED";
  const reviewLabel = product.status === "PRICE_REVIEW_REQUIRED" ? t("priceReviewRequired") : t("productDetailsReview");
  const listedMrp = Number.isFinite(product.mrp) && product.mrp > 0 ? product.mrp : 0;

  const handleAdd = () => {
    if (!authReady) return;
    if (!authUser) { openAuthGate("checkout"); return; }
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

  const handleWishlistToggle = () => {
    if (!authReady) return;
    if (!authUser) { openAuthGate("protected"); return; }
    useStore.getState().toggleWishlist(product.id);
  };

  return (
    <ProductCard3D>
    <article role="group" aria-label={t("productLabel") + " " + productName} className="catalogue-card product-card relative flex h-full flex-col rounded-[22px] p-3 sm:p-4">
      <button type="button" onClick={handleWishlistToggle} disabled={!authReady} aria-pressed={isSaved} aria-label={(isSaved ? t("removeFromWishlist") : t("addToWishlist")) + " — " + productName} title={isSaved ? t("removeFromWishlist") : t("addToWishlist")} className="absolute right-5 top-5 z-20 grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-slate-950/75 text-white shadow-lg backdrop-blur-md transition-colors hover:border-rose-200/35 hover:text-rose-200 focus-visible:amber">
        <Heart size={17} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
      </button>
      <Link href={"/product/" + encodeURIComponent(product.id) + "/"} prefetch={false} className="product-card__details block min-w-0 flex-1 rounded-xl focus-visible:amber">
        <div onPointerMove={handlePointerMove} className="relative">
          <ProductArtwork product={product} showAttribution={false} />
          <div className="pointer-events-none absolute left-2 top-2 z-10 flex flex-wrap gap-1.5">
            {product.images.length > 1 && <span data-testid="product-card-image-count" className="rounded-full border border-white/20 bg-slate-950/85 px-2 py-1 text-[9px] font-bold text-white">{product.images.length} {lang === "hi" ? "तस्वीरें" : "photos"}</span>}
            {product.variantCount > 1 && <span data-testid="product-card-variant-badge" className="rounded-full border border-sky-200/20 bg-slate-950/85 px-2 py-1 text-[9px] font-bold text-sky-100">{product.variantCount} {lang === "hi" ? "विकल्प" : "variants"}</span>}
            {product.variantCount <= 1 && <span className="rounded-full border border-white/15 bg-slate-950/80 px-2 py-1 text-[9px] font-bold text-white/85">{lang === "hi" ? "त्वरित देखें" : "Quick view"}</span>}
          </div>
        </div>
        <div className="flex min-w-0 flex-col px-1 pb-2">
          <p className="mb-2 truncate text-[9px] font-bold uppercase tracking-[0.16em] text-teal-100/85">{categoryLabel(product.category)}</p>
          {product.translationStatus === "pending" && <span className="mb-1 inline-flex w-fit rounded-full border border-amber-200/20 bg-amber-200/[0.07] px-2 py-1 text-[9px] font-semibold text-amber-100/90">{t("translationPending")}</span>}
          <h3 className="mb-2 line-clamp-2 min-h-[2.6em] text-[12px] font-bold leading-[1.3] text-white sm:text-sm">{productName}</h3>
          <p className="line-clamp-2 min-h-[2.7em] text-[11px] leading-relaxed text-slate-200/85">{productDescription || t("productDescriptionUnavailable")}</p>
        </div>
        <div className="mb-3 border-t border-white/[0.075] px-1 pt-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
            <div data-testid="product-card-pricing" data-official-mrp={product.mrp} data-offer-price={product.offerPrice} className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><del className="text-[11px] font-medium text-white/55">{formatPrice(listedMrp, lang)}</del><strong className="price-architecture__selling text-base">{formatPrice(product.offerPrice, lang)}</strong></div>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2"><p className="text-[9px] font-medium uppercase tracking-[0.13em] text-white/75">{lang === "hi" ? "ऑफ़र मूल्य" : "Offer price"}</p>{listedMrp > product.offerPrice && <span data-testid="product-card-discount" className="rounded-full bg-emerald-200/10 px-2 py-1 text-[9px] font-extrabold text-emerald-100">-{Math.round((listedMrp-product.offerPrice)/listedMrp*100)}%</span>}</div>
        </div>
      </Link>
      <button
        type="button"
        onClick={handleAdd}
        aria-label={canOrder ? (added ? t("addedToCart") : inCart ? t("addAnother") : t("addToCart")) + " — " + productName : reviewLabel}
        disabled={!authReady || !canOrder}
        className={"flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-extrabold transition-all active:scale-[0.98] focus-visible:amber " + (added || inCart ? "border border-teal-200/25 bg-teal-200/[0.10] text-teal-100" : canOrder ? "btn-cyan" : "cursor-not-allowed border border-white/10 bg-white/[0.045] text-white/75")}
      >
        {canOrder ? added ? <><Check size={14} aria-hidden="true" />{t("addedToCart")}</> : inCart ? <><Plus size={14} aria-hidden="true" />{t("addAnother")}</> : <><Plus size={14} aria-hidden="true" />{t("addToCart")}</> : reviewLabel}
      </button>
    </article>
    </ProductCard3D>
  );
}

export default memo(ProductCard);
