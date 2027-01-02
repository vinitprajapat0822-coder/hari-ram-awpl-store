"use client";
/* eslint-disable @next/next/no-img-element -- Native srcSet selects responsive local home WebP variants. */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/i18n/useLanguage";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/data/products";
import HomeAddButton from "@/components/HomeAddButton";
import HariramBrandMark from "@/components/HariramBrandMark";
import { useHydrated } from "@/hooks/useHydrated";
import { getHomeProductImage } from "@/lib/home-product-images";

type Props = { products: Product[] };
function homeImageSrcSet(src: string): string {
  const base = src.replace(/\.webp$/i, "");
  return [160, 240, 320].map((width) => base + "-" + width + ".webp " + width + "w")
    .concat([src + " 420w"]).join(", ");
}

function keyInfoFor(product: Product, lang: "en" | "hi", fallback: string) {
  const description = lang === "hi" ? product.descriptionHi : product.description || product.descriptionHi;
  const firstLine = description?.split(/[.!?।]/)[0]?.trim();
  return firstLine || fallback;
}

export default function ProductHeroCarousel({ products }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const { lang, t } = useLanguage();
  const hydrated = useHydrated();

  useEffect(() => () => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
  }, []);

  const scrollToSlide = (index: number) => {
    const track = trackRef.current;
    if (!track || products.length === 0) return;
    const safeIndex = Math.max(0, Math.min(index, products.length - 1));
    track.scrollTo({
      left: safeIndex * track.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
    setActiveIndex(safeIndex);
  };

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || paused || products.length < 2) return;
    // Keep the initial mobile viewport stable while the first-screen product
    // images finish rendering; preserve the faster carousel cadence on desktop.
    const intervalMs = window.matchMedia("(max-width: 640px)").matches ? 12000 : 4500;
    const timer = window.setInterval(() => {
      const track = trackRef.current;
      if (!track) return;
      const next = (activeIndex + 1) % products.length;
      track.scrollTo({ left: next * track.clientWidth, behavior: "smooth" });
      setActiveIndex(next);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [activeIndex, paused, products.length]);

  const pauseForTouch = () => {
    setPaused(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
  };

  const resumeAfterTouch = () => {
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setPaused(false), 4500);
  };

  if (products.length === 0) return null;

  return (
    <section
      className="home-hero-carousel"
      aria-label={t("homeCarouselLabel")}
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={pauseForTouch}
      onTouchEnd={resumeAfterTouch}
      onTouchCancel={resumeAfterTouch}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="mb-3 flex items-center gap-2 px-4 sm:px-6">
        <HariramBrandMark className="h-8 w-8 shrink-0" />
        <span className="min-w-0 truncate text-[11px] font-black tracking-[0.04em] text-white sm:text-sm"><span className="hidden sm:inline">HariRam AWPL Hub</span><span className="sm:hidden">HR Wellness</span></span>
      </div>
      <div
        ref={trackRef}
        className="home-hero-carousel__track no-scrollbar"
        onScroll={(event) => {
          const width = event.currentTarget.clientWidth || 1;
          const next = Math.round(event.currentTarget.scrollLeft / width);
          setActiveIndex((current) => current === next ? current : next);
        }}
      >
        {products.map((product, index) => {
          const name = lang === "hi" && product.nameHi ? product.nameHi : product.name;
          const imageSource = getHomeProductImage(product.image);
          return (
            <article
              key={product.id}
              className={"home-hero-carousel__slide" + (activeIndex === index ? " is-active" : "")}
              aria-roledescription="slide"
              aria-label={t("homeCarouselSlide") + " " + (index + 1) + " " + t("of") + " " + products.length}
            >
              <div className="home-hero-carousel__image">
                {imageSource && index === activeIndex ? (
                  <img
                    src={imageSource}
                    srcSet={imageSource.includes("/home-products/") ? homeImageSrcSet(imageSource) : undefined}
                    alt={name}
                    loading="eager"
                    decoding="async"
                    fetchPriority={index === 0 ? "high" : "auto"}
                    sizes="(max-width: 640px) 42vw, 280px"
                    className="absolute inset-0 h-full w-full object-contain p-3"
                  />
                ) : (
                  <span className="home-hero-carousel__image-placeholder" aria-hidden="true">{imageSource ? "" : t("imageUnavailable")}</span>
                )}
              </div>
              <div className="home-hero-carousel__copy">
                <span className="home-hero-carousel__eyebrow">{t("homeFeaturedTag")}</span>
                {index === 0 ? <h1 className="home-hero-carousel__title">{name}</h1> : <h2 className="home-hero-carousel__title">{name}</h2>}
                <p className="home-hero-carousel__info">{keyInfoFor(product, lang, t("homeProductInfo"))}</p>
                <p data-testid="carousel-product-pricing" className="home-hero-carousel__price flex flex-wrap items-baseline gap-x-2">
                  <span>{t("mrp")}</span>
                  <del>{formatPrice(product.mrp, lang)}</del>
                  <strong>{formatPrice(product.offerPrice, lang)}</strong>
                  <span>{lang === "hi" ? "ऑफ़र मूल्य" : "Offer price"}</span>
                </p>
                <div className="home-hero-carousel__actions">
                  <HomeAddButton product={product} compact />
                  <Link
                    href={"/product/" + encodeURIComponent(product.id) + "/"}
                    prefetch={false}
                    aria-disabled={!hydrated}
                    tabIndex={hydrated ? 0 : -1}
                    className={"home-hero-carousel__view" + (hydrated ? "" : " pointer-events-none")}
                  >
                    {t("homeView")}
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      {products.length > 1 && (
        <div className="home-hero-carousel__dots" role="group" aria-label={t("homeCarouselLabel")}>
          {products.map((product, index) => (
            <button
              key={product.id}
              type="button"
              aria-label={t("homeCarouselSlide") + " " + (index + 1)}
              aria-current={activeIndex === index ? "true" : undefined}
              className={activeIndex === index ? "is-active" : ""}
              onClick={() => scrollToSlide(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
