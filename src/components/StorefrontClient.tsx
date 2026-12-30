"use client";
/* eslint-disable @next/next/no-img-element -- Native srcSet selects exact local WebP widths in the static Pages export. */

import { Fragment, memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import type { KeyboardEvent, UIEvent } from "react";
import { Search, X, ArrowRight, Heart } from "lucide-react";
import type { Product } from "@/data/products";
import CategorySurfer from "@/components/CategorySurfer";
import ProductHeroCarousel from "@/components/ProductHeroCarousel";
import HomeAddButton from "@/components/HomeAddButton";
import { useLanguage } from "@/i18n/useLanguage";
import { rankProducts } from "@/lib/product-search";
import { formatPrice } from "@/lib/utils";
import { useStore } from "@/store/useStore";
import { useAuthGate } from "@/components/auth/AuthGateProvider";
import { getHomeProductImage } from "@/lib/home-product-images";
const ProductQuickViewOverlay = dynamic(() => import("@/components/ProductQuickViewOverlay"), { ssr: false });
const AwplScrollAssembly = dynamic(() => import("@/components/AwplScrollAssembly"));

type Props = {
  initialProducts: Product[];
  heroProducts?: Product[];
  productCount: number;
  categories: string[];
  showAssembly?: boolean;
  // Retained for the dedicated /products route, which shares this catalogue surface.
  featuredProduct?: Product | null;
  categoryCount?: number;
  populatedCategoryCount?: number;
  featuredCategories?: string[];
};

const PAGE_SIZE = 24;
const BASE_PATH = "/hari-ram-awpl-store";

// Server rendering and the first hydration pass use false; after hydration,
// useSyncExternalStore observes the browser snapshot without effect setState.
const subscribeToHydration = () => () => undefined;
const getClientReadySnapshot = () => true;
const getServerReadySnapshot = () => false;
function productImageSrcSet(product: Product): string | undefined {
  const value = product.imageSrcSets?.[0];
  if (!value) return undefined;
  return value.split(",").map((candidate) => {
    const [src, width] = candidate.trim().split(/\s+/);
    return src && width ? BASE_PATH + src + " " + width : "";
  }).filter(Boolean).join(", ");
}
function homeImageSrcSet(src: string): string {
  const base = src.replace(/\.webp$/i, "");
  return [160, 240, 320].map((width) => base + "-" + width + ".webp " + width + "w")
    .concat([src + " 420w"]).join(", ");
}
type SortMode = "recommended" | "name-asc" | "price-asc" | "price-desc";

const HomeProductTile = memo(function HomeProductTile({ product, onQuickView }: { product: Product; onQuickView: (product: Product) => void }) {
  const { lang, t } = useLanguage();
  const isSaved = useStore((state) => state.wishlistIds.includes(product.id));
  const { user, authReady, openAuthGate } = useAuthGate();
  const name = lang === "hi" && product.nameHi ? product.nameHi : product.name;
  const canShowMrp = product.status === "VERIFIED" && Number.isFinite(product.mrp) && product.mrp > 0;
  const firstEnrichedImage = product.images[0];
  const imageSource = firstEnrichedImage?.startsWith("/products/") ? BASE_PATH + firstEnrichedImage : getHomeProductImage(product.image);

  const toggleWishlist = () => {
    if (!authReady) return;
    if (!user) { openAuthGate("protected"); return; }
    useStore.getState().toggleWishlist(product.id);
  };

  return (
    <article role="group" aria-label={t("productLabel") + " " + name} className="home-product-tile relative">
      <Link
        href={"/product/" + encodeURIComponent(product.id) + "/"}
        prefetch={false}
        className="home-product-tile__link product-card__details"
        aria-haspopup="dialog"
        onClick={(event) => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          onQuickView(product);
        }}
      >
        <div className="home-product-tile__image">
          {imageSource && product.imageStatus === "VERIFIED" ? (
            <img
              src={imageSource}
              srcSet={productImageSrcSet(product) ?? (imageSource.includes("/home-products/") ? homeImageSrcSet(imageSource) : undefined)}
              alt={name}
              width={420}
              height={420}
              loading="lazy"
              decoding="async"
              fetchPriority="low"
              sizes="(max-width: 640px) 42vw, 22vw"
              className="absolute inset-0 h-full w-full object-contain p-2.5"
            />
          ) : (
            <span className="home-product-tile__image-placeholder px-2 text-center text-[10px] text-white/50" aria-hidden="true">{imageSource ? "" : t("imageUnavailable")}</span>
          )}
        </div>
        <h2 className="home-product-tile__name">{name}</h2>
      </Link>
      <button
        type="button"
        onClick={toggleWishlist}
        disabled={!authReady}
        aria-pressed={isSaved}
        aria-label={(isSaved ? t("removeFromWishlist") : t("addToWishlist")) + " — " + name}
        title={isSaved ? t("removeFromWishlist") : t("addToWishlist")}
        className="home-product-tile__wishlist"
      >
        <Heart size={15} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
      </button>
      <div className="home-product-tile__bottom">
        <div data-testid="home-product-tile-pricing" className="home-product-tile__price">
          {canShowMrp ? <><span>{t("mrp")}</span><del>{formatPrice(product.mrp, lang)}</del><strong>{formatPrice(product.offerPrice, lang)}</strong>{product.mrp > product.offerPrice && <span data-testid="home-discount" className="rounded-full bg-emerald-200/10 px-2 py-1 font-extrabold text-emerald-100">-{Math.round((product.mrp-product.offerPrice)/product.mrp*100)}%</span>}<span>{lang === "hi" ? "ऑफ़र मूल्य" : "Offer price"}</span></> : <strong>{t("priceReviewRequired")}</strong>}
        </div>
        <HomeAddButton product={product} compact />
      </div>
    </article>
  );
});

function ProductGridSkeleton() {
  return (
    <div className="home-product-skeleton-grid" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div className="home-product-skeleton" key={index}>
          <span className="home-product-skeleton__image" />
          <span className="home-product-skeleton__line" />
          <span className="home-product-skeleton__short-line" />
        </div>
      ))}
    </div>
  );
}

export default function StorefrontClient({ initialProducts, heroProducts = [], productCount, categories, showAssembly = false }: Props) {
  const [catalogue, setCatalogue] = useState<Product[]>(initialProducts);
  const clientReady = useSyncExternalStore(
    subscribeToHydration,
    getClientReadySnapshot,
    getServerReadySnapshot,
  );
  const [catalogueReady, setCatalogueReady] = useState(false);
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const cataloguePromise = useRef<Promise<Product[]> | null>(null);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const [page, setPage] = useState(1);
  const [sortMode, setSortMode] = useState<SortMode>("recommended");
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const cataloguePaneRef = useRef<HTMLElement | null>(null);
  const categoryScrollPositions = useRef<Map<string, number>>(new Map());
  const pageByCategory = useRef<Map<string, number>>(new Map([["All", 1]]));
  const router = useRouter();
  const { lang, t, categoryLabel, formatNumber } = useLanguage();


  async function ensureCatalogue(): Promise<Product[]> {
    if (catalogueReady) return catalogue;
    if (!cataloguePromise.current) {
      setCatalogueLoading(true);
      cataloguePromise.current = import("@/data/products")
        .then((module) => module.products)
        .catch((error) => {
          cataloguePromise.current = null;
          throw error;
        })
        .finally(() => setCatalogueLoading(false));
    }
    const fullCatalogue = await cataloguePromise.current;
    setCatalogue(fullCatalogue);
    setCatalogueReady(true);
    return fullCatalogue;
  }

  const productsByCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const product of catalogue) {
      const current = map.get(product.category);
      if (current) current.push(product);
      else map.set(product.category, [product]);
    }
    return map;
  }, [catalogue]);

  const categoryProducts = activeCategory === "All" ? catalogue : (productsByCategory.get(activeCategory) ?? []);

  const filtered = useMemo(
    () => rankProducts(categoryProducts, search),
    [categoryProducts, search],
  );

  const suggestionResults = useMemo(() => {
    if (search.trim().length < 2) return [];
    return rankProducts(categoryProducts, search).slice(0, 5);
  }, [categoryProducts, search]);

  const sortedProducts = useMemo(() => {
    if (sortMode === "recommended") return filtered;
    const collator = new Intl.Collator(lang === "hi" ? "hi-IN" : "en-IN", { sensitivity: "base", numeric: true });
    return [...filtered].sort((left, right) => {
      if (sortMode === "name-asc") return collator.compare(
        lang === "hi" ? left.nameHi || left.name : left.name,
        lang === "hi" ? right.nameHi || right.name : right.name
      );
      if (sortMode === "price-asc") return left.mrp - right.mrp || collator.compare(left.name, right.name);
      return right.mrp - left.mrp || collator.compare(left.name, right.name);
    });
  }, [filtered, lang, sortMode]);

  const visibleProducts = sortedProducts.slice(0, page * PAGE_SIZE);
  const visibleProductGroups = useMemo(() => {
    const groups: Array<{ key: string; label: string; products: Product[] }> = [];
    const groupMap = new Map<string, { key: string; label: string; products: Product[] }>();
    for (const product of visibleProducts) {
      const label = product.subcategory?.trim() || categoryLabel(product.category);
      const key = product.category + "::" + (product.subcategory?.trim() || product.category);
      let group = groupMap.get(key);
      if (!group) {
        group = { key, label, products: [] };
        groupMap.set(key, group);
        groups.push(group);
      }
      group.products.push(product);
    }
    return groups;
  }, [visibleProducts, categoryLabel]);

  useLayoutEffect(() => {
    const pane = cataloguePaneRef.current;
    if (!pane) return;
    pane.scrollTop = categoryScrollPositions.current.get(activeCategory) ?? 0;
  }, [activeCategory]);

  const categoryPending = !search.trim() && ["Wellness", "Wellroot", "Agriculture", "Veterinary"].includes(activeCategory);
  const resultCount = catalogueReady || search.trim() || activeCategory !== "All" ? filtered.length : productCount;
  const hasMore = visibleProducts.length < sortedProducts.length || (!catalogueReady && !search.trim() && activeCategory === "All");

  const clearFilters = () => {
    setSearch("");
    setSuggestionsOpen(false);
    setActiveSuggestion(0);
    pageByCategory.current.set("All", 1);
    categoryScrollPositions.current.set("All", 0);
    setActiveCategory("All");
    setPage(1);
    if (cataloguePaneRef.current) cataloguePaneRef.current.scrollTop = 0;
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    pageByCategory.current.set(activeCategory, 1);
    categoryScrollPositions.current.set(activeCategory, 0);
    setPage(1);
    if (cataloguePaneRef.current) cataloguePaneRef.current.scrollTop = 0;
    setActiveSuggestion(0);
    setSuggestionsOpen(value.trim().length >= 2);
    if (value.trim().length >= 2) void ensureCatalogue().catch(() => undefined);
  };

  const selectSuggestion = (product: Product) => {
    setSuggestionsOpen(false);
    setActiveSuggestion(0);
    router.push("/product/" + encodeURIComponent(product.id) + "/");
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!suggestionsOpen || suggestionResults.length === 0) {
      if (event.key === "Escape") setSuggestionsOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestion((current) => Math.min(current + 1, suggestionResults.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestion((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectSuggestion(suggestionResults[activeSuggestion] ?? suggestionResults[0]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setSuggestionsOpen(false);
    }
  };

  const handleCategorySelect = (category: string) => {
    const pane = cataloguePaneRef.current;
    if (pane) categoryScrollPositions.current.set(activeCategory, pane.scrollTop);
    setActiveCategory(category);
    setPage(pageByCategory.current.get(category) ?? 1);
    if (category !== "All") void ensureCatalogue().catch(() => undefined);
  };

  const handleCataloguePaneScroll = (event: UIEvent<HTMLElement>) => {
    categoryScrollPositions.current.set(activeCategory, event.currentTarget.scrollTop);
  };

  const handleLoadMore = () => {
    if (!catalogueReady) {
      void ensureCatalogue().then(() => {
        pageByCategory.current.set(activeCategory, 2);
        setPage(2);
      }).catch(() => undefined);
      return;
    }
    setPage((current) => {
      const nextPage = current + 1;
      pageByCategory.current.set(activeCategory, nextPage);
      return nextPage;
    });
  };

  return (
    <>
      <main className="min-h-screen pb-28 md:pb-16">
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-3 sm:px-6 sm:pt-5">
        <ProductHeroCarousel products={heroProducts} />
        {showAssembly ? <AwplScrollAssembly /> : null}
        <section className="home-search-section" aria-label={t("homeSearchHint")}>
          <div className="home-search-shell">
            <Search size={18} className="shrink-0 text-teal-100/75" aria-hidden="true" />
            <input
              type="search"
              value={search}
              disabled={!clientReady}
              aria-busy={!clientReady}
              onChange={(event) => handleSearchChange(event.target.value)}
              onFocus={() => setSuggestionsOpen(search.trim().length >= 2)}
              onKeyDown={handleSearchKeyDown}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={suggestionsOpen && suggestionResults.length > 0}
              aria-controls={suggestionsOpen && suggestionResults.length > 0 ? "home-search-suggestions" : undefined}
              aria-activedescendant={suggestionsOpen && suggestionResults[activeSuggestion] ? "home-search-option-" + activeSuggestion : undefined}
              placeholder={t("homeSearchPlaceholder")}
              aria-label={t("searchProducts")}
            />
            {search && (
              <button type="button" onClick={() => { setSearch(""); setSuggestionsOpen(false); }} aria-label={t("clearSearch")}>
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          {suggestionsOpen && suggestionResults.length > 0 && (
            <div id="home-search-suggestions" role="listbox" aria-label={t("searchSuggestions")} className="home-search-suggestions">
              {suggestionResults.map((product, index) => (
                <button
                  id={"home-search-option-" + index}
                  key={product.id}
                  type="button"
                  role="option"
                  aria-selected={activeSuggestion === index}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectSuggestion(product)}
                >
                  <span>{lang === "hi" && product.nameHi ? product.nameHi : product.name}</span>
                  <strong>{formatPrice(product.mrp, lang)}</strong>
                </button>
              ))}
            </div>
          )}
        </section>
        <div className="catalogue-split-layout" data-testid="catalogue-split-layout">
          <aside className="catalogue-category-rail" data-testid="catalogue-category-rail" aria-label={t("categoryNavigation")}>
            <div className="catalogue-category-rail__heading">
              <p>{lang === "hi" ? "कैटलॉग ब्राउज़ करें" : "BROWSE COLLECTIONS"}</p>
              <h2>{lang === "hi" ? "श्रेणियाँ" : "Categories"}</h2>
              <span>{formatNumber(categories.length)} {lang === "hi" ? "सक्रिय श्रेणियाँ" : "catalogue categories"}</span>
            </div>
            <CategorySurfer categories={categories} activeCategory={activeCategory} onSelect={handleCategorySelect} />
          </aside>
          <section
            ref={cataloguePaneRef}
            className="home-catalogue catalogue-collection"
            id="catalogue-category-panel"
            data-testid="catalogue-product-pane"
            role="region"
            aria-label={t("homeGridHeading")}
            aria-labelledby={"category-tab-" + activeCategory.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}
            tabIndex={0}
            onScroll={handleCataloguePaneScroll}
          >
            <div className="home-catalogue__meta">
              <div className="catalogue-collection__title">
                <p>{lang === "hi" ? "संग्रह" : "COLLECTION"}</p>
                <h2>{activeCategory === "All" ? t("homeGridHeading") : categoryLabel(activeCategory)}</h2>
              </div>
            <span aria-live="polite">{formatNumber(resultCount)} {t("resultCount")}</span>
            <label htmlFor="catalogue-sort" className="sr-only">{t("sortProducts")}</label>
            <select
              id="catalogue-sort"
              aria-label={t("sortProducts")}
              value={sortMode}
              onChange={(event) => {
                setSortMode(event.target.value as SortMode);
                pageByCategory.current.set(activeCategory, 1);
                setPage(1);
                categoryScrollPositions.current.set(activeCategory, 0);
                if (cataloguePaneRef.current) cataloguePaneRef.current.scrollTop = 0;
                if (!catalogueReady) void ensureCatalogue().catch(() => undefined);
              }}
            >
              <option value="recommended">{t("sortRecommended")}</option>
              <option value="name-asc">{t("sortNameAsc")}</option>
              <option value="price-asc">{t("sortPriceAsc")}</option>
              <option value="price-desc">{t("sortPriceDesc")}</option>
            </select>
          </div>
          {filtered.length === 0 ? (
            <div className="home-empty-state">
              <Search size={22} aria-hidden="true" />
              <h3>{categoryPending ? t("categoryDisabled") : t("noMatches")}</h3>
              <p>{categoryPending ? t("categoryDisabledHelp") : t("noMatchesHelp")}</p>
              <button type="button" onClick={clearFilters}>{t("resetCatalogue")}</button>
            </div>
          ) : (
            <>
              <div className="home-product-grid" data-testid="product-grid" aria-busy={catalogueLoading}>
                {visibleProductGroups.map((group) => (
                  <Fragment key={group.key}>
                    <h3 className="home-product-grid__group-title">{group.label}</h3>
                    {group.products.map((product) => <HomeProductTile key={product.id} product={product} onQuickView={setQuickViewProduct} />)}
                  </Fragment>
                ))}
              </div>
              {catalogueLoading && <ProductGridSkeleton />}
              {hasMore && (
                <div className="home-load-more">
                  <button type="button" onClick={handleLoadMore} disabled={catalogueLoading}>
                    {catalogueLoading ? t("loading") : t("loadMore")}
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          )}
            <p className="home-catalogue__notice">{t("listedMrpNotice")}</p>
          </section>
        </div>
      </div>
      </main>
      <AnimatePresence>
        {quickViewProduct && (
          <ProductQuickViewOverlay
            key={quickViewProduct.id}
            product={quickViewProduct}
            onClose={() => setQuickViewProduct(null)}
            onSelectProduct={setQuickViewProduct}
          />
        )}
      </AnimatePresence>
    </>
  );
}
