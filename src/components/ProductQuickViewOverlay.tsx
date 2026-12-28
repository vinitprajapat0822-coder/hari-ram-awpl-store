"use client";
/* eslint-disable @next/next/no-img-element -- Responsive local WebP galleries are intentionally rendered without runtime image optimization. */

import { useEffect, useRef, useState } from "react";
import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
  Star,
  X,
} from "lucide-react";
import { ProductGallery, ProductVariantPills } from "@/components/ProductEnrichmentComponents";
import Product3DShowcase from "@/components/Product3DShowcase";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { useLanguage } from "@/i18n/useLanguage";
import { products, type Product } from "@/data/products";
import { getQuickViewRecommendations } from "@/lib/product-recommendations";
import { formatPrice } from "@/lib/utils";
import { useStore } from "@/store/useStore";

const BASE_PATH = "/hari-ram-awpl-store";

type Props = {
  product: Product;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
};

function availabilityText(product: Product, lang: "en" | "hi"): string {
  if (product.availability === "AVAILABLE") return lang === "hi" ? "सूची में उपलब्ध" : "Marked available";
  if (product.availability === "UNAVAILABLE") return lang === "hi" ? "अनुपलब्ध" : "Marked unavailable";
  if (product.availability === "REVIEW_REQUIRED") return lang === "hi" ? "पुष्टि आवश्यक" : "Review required";
  return lang === "hi" ? "स्टॉक सिंक नहीं है" : "Stock is not synced";
}

function Disclosure({
  title,
  children,
  defaultOpen = false,
  testId,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  testId: string;
}) {
  return (
    <details data-testid={testId} className="quick-view-disclosure" open={defaultOpen}>
      <summary>
        <span>{title}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="quick-view-disclosure__body">{children}</div>
    </details>
  );
}

function galleryImageSrcSet(product: Product): string | undefined {
  const value = product.imageSrcSets?.[0];
  if (!value) return undefined;
  return value.split(",").map((candidate) => {
    const [src, width] = candidate.trim().split(/\s+/);
    return src && width ? BASE_PATH + src + " " + width : "";
  }).filter(Boolean).join(", ");
}

export default function ProductQuickViewOverlay({ product, onClose, onSelectProduct }: Props) {
  const reducedMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);
  const gestureStart = useRef<{ x: number; y: number; edge: "left" | "right" | null } | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [shareStatus, setShareStatus] = useState("");
  const addToCart = useStore((state) => state.addToCart);
  const { user, authReady, openAuthGate } = useAuthGate();
  const { lang } = useLanguage();
  const hindi = lang === "hi";
  const name = hindi && product.nameHi ? product.nameHi : product.name;
  const [recommendations] = useState<Product[]>(() => getQuickViewRecommendations(product.id, products, 4));
  const orderable = product.status === "VERIFIED";
  const mrp = formatPrice(product.mrp, lang);
  const offer = formatPrice(product.offerPrice, lang);


  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const initialFocusable = dialogRef.current?.querySelector<HTMLElement>(
      'button:not([disabled]),a[href],input:not([disabled]),summary,[tabindex]:not([tabindex="-1"])',
    );
    (initialFocusable ?? dialogRef.current)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),summary,[tabindex]:not([tabindex="-1"])',
      )).filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (document.activeElement === dialogRef.current) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [onClose, product.id]);

  const handleAddToCart = () => {
    if (!authReady) return;
    if (!user) {
      openAuthGate("checkout");
      return;
    }
    if (!orderable) return;
    addToCart(product, quantity);
    setAdded(true);
  };

  const handleShare = async () => {
    const url = window.location.origin + BASE_PATH + "/product/" + encodeURIComponent(product.id) + "/";
    const shareData = {
      title: name,
      text: hindi ? "HariRam AWPL Hub पर उत्पाद देखें" : "View this product at HariRam AWPL Hub",
      url,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareStatus(hindi ? "शेयर शीट खुल गई" : "Share sheet opened");
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        setShareStatus(hindi ? "लिंक कॉपी हो गया" : "Product link copied");
        return;
      }
      setShareStatus(hindi ? "लिंक कॉपी करने के लिए उत्पाद पेज खोलें" : "Open the product page to copy its link");
    } catch {
      setShareStatus(hindi ? "शेयर रद्द किया गया" : "Sharing was cancelled");
    }
  };

  const onGestureStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") return;
    const target = event.target as HTMLElement;
    if (target.closest("button,a,input,textarea,select,summary,[data-gesture-ignore]")) return;
    const edge = event.clientX <= 26 ? "left" : event.clientX >= window.innerWidth - 26 ? "right" : null;
    if (edge) gestureStart.current = { x: event.clientX, y: event.clientY, edge };
  };
  const onGestureEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = gestureStart.current;
    gestureStart.current = null;
    if (!start || !start.edge) return;
    const dx = event.clientX - start.x;
    const dy = Math.abs(event.clientY - start.y);
    if (dy > 76) return;
    if ((start.edge === "left" && dx > 112) || (start.edge === "right" && dx < -112)) {
      onClose();
    }
  };

  const motionDuration = reducedMotion ? 0 : 0.24;

  return (
    <motion.div
        data-testid="pdp-quick-view-overlay"
        className="quick-view-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: motionDuration }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <motion.div
          ref={dialogRef}
          data-testid="pdp-quick-view-panel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
          aria-describedby="quick-view-summary"
          tabIndex={-1}
          className="quick-view-panel"
          initial={reducedMotion ? { x: 0, opacity: 1 } : { x: "100%", opacity: 0.85 }}
          animate={{ x: 0, opacity: 1 }}
          exit={reducedMotion ? { x: 0, opacity: 0 } : { x: "100%", opacity: 0.85 }}
          transition={reducedMotion
            ? { duration: 0 }
            : { type: "spring", stiffness: 340, damping: 36, mass: 0.82 }}
          onPointerDown={onGestureStart}
          onPointerUp={onGestureEnd}
          onPointerCancel={() => { gestureStart.current = null; }}
        >
          <div className="quick-view-ambient-particles" aria-hidden="true" />
          <header className="quick-view-header">
            <div className="min-w-0">
              <p className="quick-view-eyebrow">{hindi ? "त्वरित उत्पाद दृश्य" : "QUICK PRODUCT VIEW"}</p>
              <p className="quick-view-header__brand">HariRam AWPL Hub</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" className="quick-view-icon-button" onClick={handleShare} aria-label={hindi ? "उत्पाद शेयर करें" : "Share product"} data-testid="pdp-share">
                <Share2 size={17} aria-hidden="true" />
              </button>
              <button type="button" className="quick-view-icon-button" onClick={onClose} aria-label={hindi ? "त्वरित दृश्य बंद करें" : "Close quick view"} data-testid="pdp-quick-view-close">
                <X size={19} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="quick-view-scroll-area">
            <div className="quick-view-layout">
              <section className="quick-view-gallery-column" aria-label={hindi ? "उत्पाद मीडिया" : "Product media"}>
                <div className="quick-view-media-frame">
                  <span className="quick-view-media-light" aria-hidden="true" />
                  <ProductGallery product={product} />
                  <span className="quick-view-media-reflection" aria-hidden="true" />
                </div>
                <p className="quick-view-media-caption">
                  {hindi ? "उत्पाद पैक और विवरण की पुष्टि ऑर्डर से पहले करें।" : "Confirm pack details before placing an order."}
                </p>
                <div className="quick-view-stock-chip" data-testid="pdp-stock-chip">
                  <span className={product.availability === "AVAILABLE" ? "is-marked-available" : ""} />
                  {availabilityText(product, lang)}
                </div>
                <Product3DShowcase
                  productName={name}
                  packSize={product.qty || (hindi ? "पैक आकार दर्ज नहीं" : "Pack size not recorded")}
                  imageSrc={product.images[0]?.startsWith("/products/") ? BASE_PATH + product.images[0] : product.image ?? ""}
                  lang={lang}
                />
              </section>

              <section className="quick-view-details-column">
                <div className="quick-view-product-heading">
                  <p className="quick-view-category">{product.category}</p>
                  <h2 id="quick-view-title">{name}</h2>
                  <p id="quick-view-summary" className="quick-view-pack">
                    {(product.brand ? product.brand + " · " : "") + (product.qty || (hindi ? "पैक आकार दर्ज नहीं" : "Pack size not recorded"))}
                  </p>
                </div>

                <div className="quick-view-price-card" data-testid="quick-view-pricing" data-official-mrp={product.mrp} data-offer-price={product.offerPrice}>
                  <p className="quick-view-price-label">{hindi ? "सूचीबद्ध कीमत" : "LISTED PRICE"}</p>
                  <div className="quick-view-price-row">
                    <del>{mrp}</del>
                    <strong>{offer}</strong>
                    <span>{hindi ? "ऑफ़र" : "OFFER"}</span>
                  </div>
                  <ProductVariantPills product={product} />
                </div>

                <div className="quick-view-quantity-row">
                  <span>{hindi ? "मात्रा" : "Quantity"}</span>
                  <div className="quick-view-quantity-controls" role="group" aria-label={hindi ? "मात्रा चुनें" : "Select quantity"}>
                    <button type="button" aria-label={hindi ? "मात्रा घटाएँ" : "Decrease quantity"} onClick={() => setQuantity((value) => Math.max(1, value - 1))} disabled={quantity <= 1} data-testid="quick-view-quantity-decrease"><Minus size={14} /></button>
                    <output aria-live="polite" data-testid="quick-view-quantity">{quantity}</output>
                    <button type="button" aria-label={hindi ? "मात्रा बढ़ाएँ" : "Increase quantity"} onClick={() => setQuantity((value) => Math.min(99, value + 1))} disabled={quantity >= 99} data-testid="quick-view-quantity-increase"><Plus size={14} /></button>
                  </div>
                </div>

                <div className="quick-view-actions">
                  <button type="button" onClick={handleAddToCart} disabled={!authReady || !orderable} className="quick-view-add-button" data-testid="quick-view-add-to-cart">
                    <ShoppingBag size={16} aria-hidden="true" />
                    {added ? (hindi ? "कार्ट में जोड़ा गया" : "Added to cart") : (hindi ? "कार्ट में जोड़ें" : "Add to cart")}
                    <Check size={15} aria-hidden="true" className={added ? "" : "quick-view-add-check"} />
                  </button>
                  <Link className="quick-view-full-link" href={"/product/" + encodeURIComponent(product.id) + "/"}>
                    {hindi ? "पूरा विवरण" : "Full details"} <ExternalLink size={13} aria-hidden="true" />
                  </Link>
                </div>
                <p className="quick-view-share-status" aria-live="polite">{shareStatus}</p>

                <div className="quick-view-disclosures">
                  <Disclosure title={hindi ? "स्टॉक और उपलब्धता" : "Stock & availability"} testId="quick-view-stock" defaultOpen>
                    <p>{availabilityText(product, lang)}</p>
                    <p>{hindi ? "सटीक स्टॉक और डिलीवरी की पुष्टि स्टोर से करें।" : "Confirm live stock and delivery with the store. Stock is not reserved offline."}</p>
                    {product.sourceStatus === "NR_UNVERIFIED" && <p className="quick-view-warning">{hindi ? "उत्पाद स्रोत की पुष्टि लंबित है।" : "Product source is unverified; do not infer missing details."}</p>}
                    {product.status === "PRICE_REVIEW_REQUIRED" && <p className="quick-view-warning">{hindi ? "कीमत की समीक्षा आवश्यक है।" : "Price review is required before ordering."}</p>}
                  </Disclosure>

                  <Disclosure title={hindi ? "मुख्य विशेषताएँ" : "Highlights"} testId="quick-view-highlights">
                    {product.highlights.length
                      ? <ul>{product.highlights.map((item, index) => <li key={index}>{item}</li>)}</ul>
                      : <p>{hindi ? "आधिकारिक विशेषताएँ दर्ज नहीं हैं।" : "No official highlights are recorded."}</p>}
                  </Disclosure>

                  <Disclosure title={hindi ? "विशेष विवरण" : "Specifications"} testId="quick-view-specifications">
                    {product.specifications.length
                      ? <dl>{product.specifications.map((item, index) => <div key={index}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>
                      : <p>{hindi ? "आधिकारिक विशेष विवरण दर्ज नहीं हैं।" : "No official specifications are recorded."}</p>}
                  </Disclosure>

                  <Disclosure title={hindi ? "सामग्री" : "Ingredients"} testId="quick-view-ingredients">
                    {product.ingredients?.length
                      ? <p>{product.ingredients.join(", ")}</p>
                      : <p>{hindi ? "सामग्री की सूची दर्ज नहीं है।" : "Ingredient details are not recorded; check the product label."}</p>}
                  </Disclosure>

                  <Disclosure title={hindi ? "उपयोग और दिशा-निर्देश" : "Usage & directions"} testId="quick-view-directions">
                    {product.directions.length
                      ? <ol>{product.directions.map((item, index) => <li key={index}>{item}</li>)}</ol>
                      : <p>{product.description || (hindi ? "आधिकारिक उपयोग निर्देश दर्ज नहीं हैं।" : "No official directions are recorded.")}</p>}
                  </Disclosure>
                </div>

                <section className="quick-view-review-card" data-testid="quick-view-review-stats" aria-labelledby="quick-view-reviews-title">
                  <div className="quick-view-review-heading">
                    <div>
                      <p className="quick-view-eyebrow">{hindi ? "ग्राहक प्रतिक्रिया" : "CUSTOMER FEEDBACK"}</p>
                      <h3 id="quick-view-reviews-title">{hindi ? "रेटिंग और समीक्षाएँ" : "Ratings & reviews"}</h3>
                    </div>
                    <Star size={18} aria-hidden="true" />
                  </div>
                  <p className="quick-view-review-empty">{hindi ? "अभी कोई सत्यापित रेटिंग या प्रकाशित समीक्षा नहीं है।" : "No verified ratings or published reviews yet."}</p>
                  <p className="quick-view-review-count">{hindi ? "सत्यापित समीक्षा: 0" : "Verified reviews: 0"} · {hindi ? "औसत रेटिंग उपलब्ध नहीं" : "Average rating unavailable"}</p>
                </section>
              </section>
            </div>

            <section className="quick-view-recommendations" data-testid="quick-view-recommendations" aria-labelledby="quick-view-recommendations-title">
              <div className="quick-view-recommendations-heading">
                <div>
                  <p className="quick-view-eyebrow">{hindi ? "आपके लिए चुने गए" : "SELECTED FOR THIS VIEW"}</p>
                  <h3 id="quick-view-recommendations-title">{hindi ? "और उत्पाद देखें" : "More products to explore"}</h3>
                </div>
                <span>{recommendations.length} {hindi ? "उत्पाद" : "products"}</span>
              </div>
              <div className="quick-view-recommendation-grid">
                {recommendations.map((item) => {
                  const image = item.images[0]?.startsWith("/products/")
                    ? BASE_PATH + item.images[0]
                    : item.image ?? "";
                  return (
                    <button key={item.id} type="button" className="quick-view-recommendation" onClick={() => onSelectProduct(item)} data-testid="quick-view-recommendation">
                      <span className="quick-view-recommendation-image">
                        {image ? <img src={image} srcSet={galleryImageSrcSet(item)} sizes="140px" alt="" loading="lazy" decoding="async" /> : <span aria-hidden="true">HR</span>}
                      </span>
                      <span className="quick-view-recommendation-name">{hindi && item.nameHi ? item.nameHi : item.name}</span>
                      <strong>{formatPrice(item.offerPrice, lang)}</strong>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </motion.div>
    </motion.div>
  );
}
