"use client";

import { createContext, useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { en, type TranslationKey } from "./en";
type HindiTranslations = typeof import("./hi").hi;
import { formatLocalizedNumber } from "@/lib/utils";

export type Language = "en" | "hi";
type LanguageContextValue = {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey) => string;
  categoryLabel: (category: string) => string;
  formatNumber: (value: number) => string;
  formatDate: (value: Date | string | number) => string;
  translateText: (value: string) => string;
};
export const LanguageContext = createContext<LanguageContextValue | null>(null);

type PendingScrollRestore = { fallbackY: number; anchor: HTMLElement | null; anchorTop: number };

const categoryKeys: Record<string, TranslationKey> = {
  All: "categoryAll", Herbal: "categoryHerbal", "SNISS Herbal": "categoryHerbal",
  Elite: "categoryElite", "SNISS Elite": "categoryElite", "Cooking Oils": "categoryCookingOils",
  Masalas: "categoryMasalas", "Baby Care": "categoryBabyCare", "Home Care": "categoryHomeCare",
  Apparels: "categoryApparels", apparels: "categoryApparels", apparel: "categoryApparels",
  Food: "categoryFood", Others: "categoryOthers",
  "SNISS Fragrances": "categoryFragrances", "SNISS Cosmetic": "categoryCosmetic",
  Wellness: "categoryWellness", Wellroot: "categoryWellroot", Agriculture: "categoryAgriculture",
  Veterinary: "categoryVeterinary", "Oral Care": "categoryOralCare",
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [lang, setLangState] = useState<Language>("en");
  const [ready, setReady] = useState(false);
  const [hindiTranslations, setHindiTranslations] = useState<HindiTranslations | null>(null);
  const hindiTranslationsRef = useRef<HindiTranslations | null>(null);
  const hindiLoadPromise = useRef<Promise<HindiTranslations> | null>(null);
  const languageSelectionVersion = useRef(0);
  const [, startTransition] = useTransition();
  const pendingScrollRestore = useRef<PendingScrollRestore | null>(null);
  const pendingOverflowAnchor = useRef<{ root: string; body: string; scrollBehavior: string } | null>(null);
  const textState = useRef(new WeakMap<Text, { source: string; rendered: string }>());
  const attributeState = useRef(new WeakMap<Element, Map<string, { source: string; rendered: string }>>());
  const translatedTextNodes = useRef(new Set<Text>());
  const translatedAttributeElements = useRef(new Set<Element>());

  const loadHindiTranslations = useCallback((): Promise<HindiTranslations> => {
    if (hindiTranslationsRef.current) return Promise.resolve(hindiTranslationsRef.current);
    if (!hindiLoadPromise.current) {
      hindiLoadPromise.current = import("./hi")
        .then((module) => {
          hindiTranslationsRef.current = module.hi;
          setHindiTranslations(module.hi);
          return module.hi;
        })
        .catch((error: unknown) => {
          hindiLoadPromise.current = null;
          throw error;
        });
    }
    return hindiLoadPromise.current;
  }, []);

  // A height reserve is needed only while the same route is being translated.
  // Clear it on route navigation so a previous long page cannot add blank space
  // to a shorter destination page.
  useEffect(() => {
    document.documentElement.style.minHeight = "";
    document.body.style.minHeight = "";
    const previousAnchor = pendingOverflowAnchor.current;
    if (previousAnchor) {
      document.documentElement.style.overflowAnchor = previousAnchor.root;
      document.body.style.overflowAnchor = previousAnchor.body;
      document.documentElement.style.scrollBehavior = previousAnchor.scrollBehavior;
      pendingOverflowAnchor.current = null;
    }
    pendingScrollRestore.current = null;
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    const restoreLanguage = async () => {
      const restoreVersion = languageSelectionVersion.current;
      let savedLanguage: Language | null = null;
      try {
        const saved = window.localStorage.getItem("lang");
        if (saved === "hi" || saved === "en") savedLanguage = saved;
      } catch {
        // The default language remains available when storage is disabled.
      }

      if (savedLanguage === "hi") {
        try {
          await loadHindiTranslations();
          if (!cancelled && languageSelectionVersion.current === restoreVersion) {
            setLangState("hi");
          }
        } catch {
          // Keep English available if the optional Hindi chunk cannot load.
        }
      } else if (savedLanguage === "en" && languageSelectionVersion.current === restoreVersion) {
        setLangState("en");
      }

      if (!cancelled) setReady(true);
    };

    void restoreLanguage();
    return () => { cancelled = true; };
  }, [loadHindiTranslations]);

  useEffect(() => {
    if (!ready) {
      delete document.documentElement.dataset.languageReady;
      return;
    }
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    document.documentElement.dataset.languageReady = "true";
    try { window.localStorage.setItem("lang", lang); } catch { /* In-memory language still works. */ }
  }, [lang, ready]);

  const setLang = useCallback((next: Language) => {
    const selectionVersion = ++languageSelectionVersion.current;
    if (next === lang) {
      try { window.localStorage.setItem("lang", next); } catch { /* In-memory language still works. */ }
      document.documentElement.lang = next;
      document.documentElement.dataset.lang = next;
      // Queue the explicit choice even when this callback captured the same
      // value: a saved-language restore may already have queued a competing
      // state update that has not committed to this render yet.
      startTransition(() => setLangState(next));
      return;
    }

    const applyLanguage = () => {
    if (languageSelectionVersion.current !== selectionVersion) return;
    document.documentElement.lang = next;
    document.documentElement.dataset.lang = next;
    const scrollY = window.scrollY;
    if (!pendingOverflowAnchor.current) {
      pendingOverflowAnchor.current = {
        root: document.documentElement.style.overflowAnchor,
        body: document.body.style.overflowAnchor,
        scrollBehavior: document.documentElement.style.scrollBehavior,
      };
    }
    document.documentElement.style.overflowAnchor = "none";
    document.body.style.overflowAnchor = "none";
    // The global stylesheet enables smooth scrolling. Disable it during
    // layout correction so each measured scroll adjustment is applied now.
    document.documentElement.style.scrollBehavior = "auto";
    const minimumHeight = Math.ceil(Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight,
      document.body.getBoundingClientRect().height,
      scrollY + window.innerHeight,
    ));
    // The document element is the scrolling root in Chromium. Reserving height
    // on both root and body prevents a shorter translation from clamping scrollY.
    document.documentElement.style.minHeight = minimumHeight + "px";
    document.body.style.minHeight = minimumHeight + "px";
    // Use the route's main content container, not a potentially fixed
    // header/cart control under the viewport centre. A fixed element cannot
    // be kept at the same visual coordinate by adjusting document scroll.
    const anchor = document.querySelector<HTMLElement>("main") ?? document.body;
    pendingScrollRestore.current = {
      fallbackY: scrollY,
      anchor,
      anchorTop: anchor?.getBoundingClientRect().top ?? 0,
    };
    try { window.localStorage.setItem("lang", next); } catch { /* In-memory language still works. */ }
    startTransition(() => setLangState(next));
    };

    if (next === "hi" && !hindiTranslationsRef.current) {
      void loadHindiTranslations().then(() => {
        if (languageSelectionVersion.current === selectionVersion) applyLanguage();
      }).catch(() => undefined);
      return;
    }
    applyLanguage();
  }, [lang, startTransition, loadHindiTranslations]);

  const translationMap = useMemo(() => {
    const map = new Map<string, string>();
    if (!hindiTranslations) return map;
    (Object.keys(en) as TranslationKey[]).forEach((key) => map.set(en[key], hindiTranslations[key]));
    return map;
  }, [hindiTranslations]);

  const translateText = useCallback((value: string) => {
    if (lang === "en") return value;
    return translationMap.get(value.trim()) ?? value;
  }, [lang, translationMap]);

  useEffect(() => {
    if (typeof document === "undefined" || !document.body) return;

    const restorePendingScroll = () => {
      const snapshot = pendingScrollRestore.current;
      if (!snapshot) return;

      let frames = 0;
      const restoreVisualAnchor = () => {
        const delta = snapshot.anchor?.isConnected
          ? snapshot.anchor.getBoundingClientRect().top - snapshot.anchorTop
          : 0;
        const scrollingElement = document.scrollingElement ?? document.documentElement;
        const targetY = Math.max(0, scrollingElement.scrollTop + delta);
        // Write only to the browser's actual document scroll root. Writing to
        // body as well can create a second scroll offset when body overflow is
        // auto, which compounds the correction after horizontal clipping.
        scrollingElement.scrollTop = targetY;
        window.scrollTo({ left: 0, top: targetY, behavior: "instant" });
      };

      const keepAnchorStable = () => {
        if (pendingScrollRestore.current !== snapshot) return;
        restoreVisualAnchor();
        frames += 1;
        if (frames < 60) {
          requestAnimationFrame(keepAnchorStable);
          return;
        }

        restoreVisualAnchor();
        const previousAnchor = pendingOverflowAnchor.current;
        if (previousAnchor) {
          document.documentElement.style.overflowAnchor = previousAnchor.root;
          document.body.style.overflowAnchor = previousAnchor.body;
          document.documentElement.style.scrollBehavior = previousAnchor.scrollBehavior;
          pendingOverflowAnchor.current = null;
        }
        restoreVisualAnchor();
        if (pendingScrollRestore.current === snapshot) pendingScrollRestore.current = null;
      };

      // Wait for Hindi font metrics before correcting layout movement, then
      // keep the reader's visual anchor stable through subsequent paint frames.
      void document.fonts.ready.then(() => requestAnimationFrame(keepAnchorStable));
    };

    // The normal English storefront is already rendered from the translation
    // dictionary. Do not walk the entire hydrated page or install a global
    // MutationObserver until Hindi fallback translation is actually required.
    if (lang === "en") {
      translatedTextNodes.current.forEach((node) => {
        const state = textState.current.get(node);
        if (state && node.nodeValue === state.rendered && state.rendered !== state.source) {
          node.nodeValue = state.source;
          textState.current.set(node, { source: state.source, rendered: state.source });
        }
      });
      translatedTextNodes.current.clear();

      translatedAttributeElements.current.forEach((element) => {
        const state = attributeState.current.get(element);
        state?.forEach((attributeState, attribute) => {
          if (element.getAttribute(attribute) === attributeState.rendered && attributeState.rendered !== attributeState.source) {
            element.setAttribute(attribute, attributeState.source);
          }
          state.set(attribute, { source: attributeState.source, rendered: attributeState.source });
        });
      });
      translatedAttributeElements.current.clear();
      restorePendingScroll();
      return;
    }

    const attributes = ["aria-label", "aria-description", "placeholder", "title", "alt"];
    const applyText = (node: Text) => {
      const current = node.nodeValue ?? "";
      const remembered = textState.current.get(node);
      const source = remembered && current === remembered.rendered ? remembered.source : current;
      if (!remembered || current !== remembered.rendered) textState.current.set(node, { source, rendered: current });
      const leading = source.match(/^\\s*/)?.[0] ?? "";
      const trailing = source.match(/\\s*$/)?.[0] ?? "";
      const body = source.slice(leading.length, source.length - trailing.length);
      const target = translationMap.get(body) ?? source;
      const previous = textState.current.get(node);
      textState.current.set(node, { source, rendered: target });
      if (target !== source) translatedTextNodes.current.add(node);
      else translatedTextNodes.current.delete(node);
      if (current !== target && previous?.rendered !== target) node.nodeValue = target;
    };
    const applyAttribute = (element: Element, attribute: string) => {
      const current = element.getAttribute(attribute);
      if (current === null) return;
      let state = attributeState.current.get(element);
      if (!state) { state = new Map(); attributeState.current.set(element, state); }
      const remembered = state.get(attribute);
      const source = remembered && current === remembered.rendered ? remembered.source : current;
      const target = translationMap.get(source.trim()) ?? source;
      state.set(attribute, { source, rendered: target });
      if (target !== source) translatedAttributeElements.current.add(element);
      if (current !== target) element.setAttribute(attribute, target);
    };
    const visit = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) { applyText(root as Text); return; }
      if (root.nodeType !== Node.ELEMENT_NODE && root !== document.body) return;
      const element = root as Element;
      if (element.matches("script,style,textarea,[data-no-translate]")) return;
      attributes.forEach((attribute) => applyAttribute(element, attribute));
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const parent = node.parentElement;
        if (parent && !parent.closest("script,style,textarea,[data-no-translate]")) applyText(node as Text);
        node = walker.nextNode();
      }
    };

    visit(document.body);
    restorePendingScroll();

    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        if (record.type === "characterData" && record.target.nodeType === Node.TEXT_NODE) applyText(record.target as Text);
        if (record.type === "attributes" && record.target instanceof Element && record.attributeName) applyAttribute(record.target, record.attributeName);
        record.addedNodes.forEach(visit);
      });
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
    return () => observer.disconnect();
  }, [lang, translationMap]);

  const t = useCallback((key: TranslationKey) => lang === "hi" ? (hindiTranslations?.[key] ?? en[key]) : en[key], [lang, hindiTranslations]);
  const categoryLabel = useCallback((category: string) => {
    const normalized = category.trim();
    const key = categoryKeys[normalized] ?? categoryKeys[normalized.toLowerCase()];
    return key ? (lang === "hi" ? (hindiTranslations?.[key] ?? en[key]) : en[key]) : normalized;
  }, [lang, hindiTranslations]);
  const formatNumber = useCallback((value: number) => formatLocalizedNumber(value, lang), [lang]);
  const formatDate = useCallback((value: Date | string | number) =>
    new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)), [lang]);
  const value = useMemo(() => ({ lang, setLang, t, categoryLabel, formatNumber, formatDate, translateText }), [lang, setLang, t, categoryLabel, formatNumber, formatDate, translateText]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
