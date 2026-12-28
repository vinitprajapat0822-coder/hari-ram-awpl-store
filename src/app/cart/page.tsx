"use client";

import Image from "next/image";
import { useState } from "react";
import { useManualReducedMotion } from "@/hooks/useManualReducedMotion";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useStore } from "@/store/useStore";
import { formatPrice } from "@/lib/utils";
import GlassCard from "@/components/GlassCard";
import Card3D from "@/components/ui/Card3D";
import { ArrowDown, ArrowLeft, CheckCircle2, Minus, Package, Plus, ShoppingBag, ShoppingCart, Trash2, Image as ImageIcon } from "lucide-react";
import { useLanguage } from "@/i18n/useLanguage";
import StoreAvailabilityCard from "@/components/StoreAvailabilityCard";
import CartOrderRequest from "@/components/CartOrderRequest";
import { LocationProvider, useLocation } from "@/providers/LocationProvider";
import { isSikarServiceable } from "@/config/pilot";
import AddressLandmarkComposer, { useAddressLandmarkDraft } from "@/components/cart/AddressLandmarkComposer";

function EmptyCartVisualPreview() {
  const systemReducedMotion = useReducedMotion();
  const manualReducedMotion = useManualReducedMotion();
  const reduceMotion = Boolean(systemReducedMotion || manualReducedMotion);
  return (
    <div className="empty-cart-preview" data-testid="empty-cart-visual-preview" data-reduced-motion={reduceMotion ? "true" : "false"} aria-hidden="true">
      <div className="empty-cart-preview__track">
        <motion.div
          className="empty-cart-preview__parcel"
          animate={reduceMotion ? { opacity: 1, y: 0, rotate: 0 } : {
            opacity: [0, 1, 1, 0.92],
            y: [-24, -4, 12, 44],
            rotate: [-4, 0, 2, 0],
          }}
          transition={reduceMotion ? { duration: 0 } : {
            duration: 2.15, ease: [0.22, 0.68, 0.28, 1], repeat: Infinity, repeatDelay: 0.45,
          }}
        >
          <Package size={27} strokeWidth={1.6} />
          <span className="empty-cart-preview__parcel-lines"><i /><i /></span>
        </motion.div>
        <motion.div
          className="empty-cart-preview__arrow"
          animate={reduceMotion ? { opacity: 0.65, y: 0 } : { opacity: [0.25, 0.75, 0.25], y: [0, 9, 0] }}
          transition={reduceMotion ? { duration: 0 } : { duration: 1.35, repeat: Infinity, ease: "easeInOut" }}
        >
          <ArrowDown size={15} />
        </motion.div>
      </div>
      <div className="empty-cart-preview__bag"><ShoppingBag size={34} strokeWidth={1.55} /></div>
    </div>
  );
}

function CartContent() {
  const { cart, user, updateQuantity, removeFromCart, getCartTotal } = useStore();
  const total = getCartTotal();
  const mrpTotal = cart.reduce((sum, item) => sum + item.product.mrp * item.quantity, 0);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const { lang, t, categoryLabel, formatNumber } = useLanguage();
  const { selectedStoreId, location } = useLocation();
  const [whatsappLangOverride, setWhatsappLangOverride] = useState<"en" | "hi" | null>(null);
  const { landmark, addressLabel } = useAddressLandmarkDraft();
  const whatsappLang = whatsappLangOverride ?? lang;
  const locationText = [location?.address, location?.city, location?.pincode].filter(Boolean).join(", ");
  const effectiveAddress = locationText || user.address.trim();
  const hasDeliveryAddress = Boolean(effectiveAddress);
  const inSikarPilot = isSikarServiceable(effectiveAddress);

  return (
    <main className={cart.length > 0 ? "min-h-screen pb-[31rem] lg:pb-16" : "min-h-screen pb-28 lg:pb-16"}>
      <div className="mx-auto max-w-5xl px-4 pt-7 sm:px-6 sm:pt-9">
        <Link href="/" prefetch={false} className="focus-visible:amber mb-5 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-white/85 transition-colors hover:text-teal-100">
          <ArrowLeft size={15} aria-hidden="true" /> {t("continueBrowsing")}
        </Link>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal-200/85">{t("yourSelection")}</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">{t("yourCart")}</h1>
            <p className="mt-1 text-xs text-white/75">{formatNumber(itemCount)} {t("itemsSelected")}</p>
          </div>
          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-teal-100/15 bg-teal-100/[0.07] text-teal-100"><ShoppingCart size={21} aria-hidden="true" /></span>
        </div>
        <StoreAvailabilityCard />
        {cart.length > 0 && <div data-testid="cart-pilot-notices" className="mb-4 space-y-2">
          <div data-testid="cart-cod-only-notice" className="rounded-xl border border-teal-100/20 bg-teal-100/[0.06] p-3">
            <span className="inline-flex rounded-full border border-teal-100/25 bg-teal-100/10 px-2.5 py-1 text-[10px] font-extrabold text-teal-50">{t("paymentCodOnlyLabel")}</span>
            <p className="mt-2 text-xs font-semibold leading-5 text-white">{t("paymentCodDirectSeller")}</p>
          </div>
          {hasDeliveryAddress && (
            <p data-testid="cart-sikar-pilot-notice" className="rounded-xl border border-amber-100/20 bg-amber-100/[0.05] p-3 text-xs leading-5 text-amber-50/90">
              <strong className="mr-1">{t("sikarPilotTitle")}:</strong>{inSikarPilot ? t("sikarServiceableNotice") : t("sikarOutsideAreaNotice")}
            </p>
          )}
          <p className="text-[10px] leading-5 text-white/65">{t("sikarStockConfirmNotice")}</p>
          <p className="text-[10px] leading-5 text-white/55">{t("sikarStoreLocationPending")}</p>
        </div>}
        {cart.length === 0 ? (
          <GlassCard className="rounded-[22px] px-6 py-12 text-center sm:py-16">
            <EmptyCartVisualPreview />
            <h2 className="mt-5 text-lg font-bold text-white">{t("cartWaiting")}</h2>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-white/85">{t("cartEmptyHelp")}</p>
            <Link href="/" prefetch={false} className="hero-cta focus-visible:amber mt-6 min-h-11">{t("browseProducts")} <ArrowLeft className="rotate-180" size={15} aria-hidden="true" /></Link>
          </GlassCard>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0 space-y-4">
              <div className="space-y-3">
                <AnimatePresence initial={false}>
                  {cart.map((item) => {
                    const name = lang === "hi" && item.product.nameHi ? item.product.nameHi : item.product.name;
                    return (
                      <motion.div
                        key={item.product.id}
                        layout
                        initial={{ opacity: 0, y: 8, rotateX: -2 }}
                        animate={{ opacity: 1, y: 0, rotateX: 0 }}
                        exit={{ opacity: 0, y: -8, scale: 0.985 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className="cart-item-perspective"
                        data-testid="cart-item-card"
                      >
                        <Card3D className="rounded-[22px]">
                          <GlassCard className="cart-item-3d rounded-[22px] p-3.5 sm:p-4" noPress>
                            <div className="flex gap-3.5">
                              <div className="product-media h-20 w-20 shrink-0 rounded-[22px] sm:h-24 sm:w-24">
                                {item.product.image && item.product.imageStatus !== "MISSING" ? (
                                  <Image src={item.product.image} alt={name + " " + t("productImageAlt")} width={176} height={176} sizes="(max-width: 640px) 80px, 96px" className="h-full w-full object-contain p-2" />
                                ) : <ImageIcon size={23} className="text-teal-100/75" aria-hidden="true" />}
                              </div>
                              <div className="min-w-0 flex-1 py-0.5">
                                <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.15em] text-teal-200/85">{categoryLabel(item.product.category)}</p>
                                <h2 className="line-clamp-2 text-sm font-bold leading-snug text-white">{name}</h2>
                                <p className="mt-1 text-[11px] text-white/75">{item.product.qty}</p>
                                <div data-testid="cart-item-pricing" className="mt-2 flex flex-col items-start gap-0.5"><del className="text-[11px] font-medium text-white/55">{formatPrice(item.product.mrp * item.quantity, lang)}</del><strong className="text-sm font-extrabold text-teal-100">{formatPrice(item.product.offerPrice * item.quantity, lang)}</strong></div>
                              </div>
                              <div className="flex shrink-0 flex-col items-end justify-between">
                                <button type="button" onClick={() => removeFromCart(item.product.id)} aria-label={t("delete") + " " + name} className="focus-visible:amber grid h-11 w-11 place-items-center rounded-xl text-white/75 transition-colors hover:bg-rose-400/10 hover:text-rose-300"><Trash2 size={15} aria-hidden="true" /></button>
                                <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.045] p-1">
                                  <motion.button type="button" whileTap={{ scale: 0.88 }} onClick={() => updateQuantity(item.product.id, item.quantity - 1)} aria-label={t("decrease") + " " + name} className="focus-visible:amber grid h-11 w-11 place-items-center rounded-lg text-white/85 transition-colors hover:bg-white/10 hover:text-white"><Minus size={13} aria-hidden="true" /></motion.button>
                                  <span data-testid="cart-item-quantity" className="min-w-6 text-center text-xs font-bold text-white" aria-live="polite">{formatNumber(item.quantity)}</span>
                                  <motion.button type="button" whileTap={{ scale: 0.88 }} onClick={() => updateQuantity(item.product.id, item.quantity + 1)} aria-label={t("increase") + " " + name} className="focus-visible:amber grid h-11 w-11 place-items-center rounded-lg text-white/85 transition-colors hover:bg-white/10 hover:text-white"><Plus size={13} aria-hidden="true" /></motion.button>
                                </div>
                              </div>
                            </div>
                          </GlassCard>
                        </Card3D>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
              <AddressLandmarkComposer />
              <p className="flex items-start gap-2 text-[10px] leading-5 text-white/75"><CheckCircle2 size={13} className="mt-0.5 shrink-0 text-teal-200/85" aria-hidden="true" />{t("stockConfirmation")}</p>
            </div>

            <aside data-testid="checkout-summary-dock" aria-label={t("checkoutDockTitle")} className="cart-checkout-dock fixed inset-x-0 bottom-[calc(5.8rem+env(safe-area-inset-bottom))] z-[65] px-3 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:px-0">
              <Card3D className="mx-auto max-w-lg rounded-[22px] lg:max-w-none">
                <GlassCard className="max-h-[42vh] overflow-y-auto rounded-[22px] border border-white/15 p-3 shadow-2xl lg:max-h-[calc(100vh-7rem)] lg:p-5" noPress>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-200/85">{t("orderSummary")}</p>
                    <span data-testid="checkout-mrp-total" className="text-sm font-black text-teal-50">{t("totalMrp")}: <del>{formatPrice(mrpTotal, lang)}</del></span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-white/85"><span>{t("items")}</span><span>{formatNumber(itemCount)}</span></div>
                  <div data-testid="checkout-offer-total" className="mt-3 flex items-center justify-between text-sm text-white/85"><span>{lang === "hi" ? "ऑफ़र मूल्य कुल" : "Offer price total"}</span><strong className="font-black text-teal-100">{formatPrice(total, lang)}</strong></div>
                  <div className="my-4 border-t border-white/10" />
                  <CartOrderRequest
                    cart={cart}
                    user={user}
                    total={total}
                    language={whatsappLang}
                    onLanguageChange={setWhatsappLangOverride}
                    selectedStoreId={selectedStoreId}
                    landmark={landmark}
                    addressLabel={addressLabel}
                    location={location}
                  />
                </GlassCard>
              </Card3D>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default function CartPage() {
  return <LocationProvider><CartContent /></LocationProvider>;
}
