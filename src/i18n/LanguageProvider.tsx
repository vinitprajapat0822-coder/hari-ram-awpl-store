"use client";

import { createContext, useCallback, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { en, type TranslationKey } from "./en";
import { hi } from "./hi";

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
  const [, startTransition] = useTransition();
  const pendingScrollRestore = useRef<PendingScrollRestore | null>(null);
  const pendingOverflowAnchor = useRef<{ root: string; body: string; scrollBehavior: string } | null>(null);
  const textState = useRef(new WeakMap<Text, { source: string; rendered: string }>());
  const attributeState = useRef(new WeakMap<Element, Map<string, { source: string; rendered: string }>>());
  const translatedTextNodes = useRef(new Set<Text>());
  const translatedAttributeElements = useRef(new Set<Element>());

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
    delete document.documentElement.dataset.languageScrollRestoring;
  }, [pathname]);

  useEffect(() => {
    let savedLanguage: Language | null = null;
    try {
      const mode = window.localStorage.getItem("hr-language-mode");
      if (mode === "device") {
        savedLanguage = window.navigator.language.toLowerCase().startsWith("hi") ? "hi" : "en";
      } else {
        const saved = window.localStorage.getItem("lang");
        if (saved === "hi" || saved === "en") savedLanguage = saved;
      }
    } catch {
      // The default language remains available when storage is disabled.
    }
    queueMicrotask(() => {
      if (savedLanguage) setLangState(savedLanguage);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = lang;
    document.documentElement.dataset.lang = lang;
    try { window.localStorage.setItem("lang", lang); } catch { /* In-memory language still works. */ }
  }, [lang, ready]);

  const setLang = useCallback((next: Language) => {
    try { window.localStorage.setItem("hr-language-mode", "manual"); } catch { /* In-memory language still works. */ }
    if (next === lang) return;
    document.documentElement.dataset.languageScrollRestoring = "true";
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
  }, [lang, startTransition]);

  const translationMap = useMemo(() => {
    const map = new Map<string, string>();
    (Object.keys(en) as TranslationKey[]).forEach((key) => map.set(en[key], hi[key]));
    return map;
  }, []);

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
      let stableFrames = 0;
      const restoreVisualAnchor = () => {
        if (pendingScrollRestore.current !== snapshot) return;
        // Protected routes can replace the temporary AuthRouteGate <main>
        // after the seeded/real session resolves. Rebind to the active main
        // landmark so a detached gate node cannot stop scroll restoration.
        if (!snapshot.anchor?.isConnected) {
          snapshot.anchor = document.querySelector<HTMLElement>("main") ?? document.body;
        }
        const delta = snapshot.anchor
          ? snapshot.anchor.getBoundingClientRect().top - snapshot.anchorTop
          : 0;
        const scrollingElement = document.scrollingElement ?? document.documentElement;
        const targetY = Math.max(0, scrollingElement.scrollTop + delta);
        // Assigning scrollTop applies the correction synchronously. Do not
        // call window.scrollTo here: the site's global smooth-scroll rule may
        // already be restored during the final post-paint correction, which
        // would animate this write and expose an intermediate displaced anchor.
        scrollingElement.scrollTop = targetY;
      };

      const keepAnchorStable = () => {
        if (pendingScrollRestore.current !== snapshot) return;
        restoreVisualAnchor();
        const remainingDelta = snapshot.anchor
          ? Math.abs(snapshot.anchor.getBoundingClientRect().top - snapshot.anchorTop)
          : 0;
        stableFrames = remainingDelta <= 1 ? stableFrames + 1 : 0;
        frames += 1;
        // Keep observing for at least 12 frames, then stop once the anchor has
        // remained stable for eight frames. The longer cap covers late font and
        // translated-content layout shifts without delaying every language toggle.
        // Do not stop while AuthRouteGate is still showing its temporary
        // unauthenticated placeholder. The session-ready render may replace
        // the anchored main landmark after the text has already stabilized.
        const authSettled = document.documentElement.dataset.authReady !== "false";
        if (frames < 240 && (frames < 12 || stableFrames < 8 || !authSettled)) {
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
        // Re-enabling native scroll anchoring can itself trigger one more
        // compensation after the next paint. Keep the snapshot active and
        // verify the anchor across additional frames after restoring the
        // browser defaults; correct any native adjustment before releasing it.
        let settleFrames = 0;
        let settleStableFrames = 0;
        const settleAfterAnchorRestore = () => {
          if (pendingScrollRestore.current !== snapshot) return;
          restoreVisualAnchor();
          const remainingDelta = snapshot.anchor
            ? Math.abs(snapshot.anchor.getBoundingClientRect().top - snapshot.anchorTop)
            : 0;
          settleStableFrames = remainingDelta <= 1 ? settleStableFrames + 1 : 0;
          settleFrames += 1;
          if (settleFrames < 120 && (settleFrames < 12 || settleStableFrames < 8)) {
            requestAnimationFrame(settleAfterAnchorRestore);
            return;
          }
          restoreVisualAnchor();
          pendingScrollRestore.current = null;
          delete document.documentElement.dataset.languageScrollRestoring;
        };
        requestAnimationFrame(() => requestAnimationFrame(settleAfterAnchorRestore));
      };

      // Correct once immediately from the committed translated layout, so the
      // anchor does not drift while asynchronous font metrics settle. Continue
      // observing after fonts.ready to handle any later font/layout movement.
      restoreVisualAnchor();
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

  const t = useCallback((key: TranslationKey) => lang === "hi" ? hi[key] : en[key], [lang]);
  const categoryLabel = useCallback((category: string) => {
    const normalized = category.trim();
    const key = categoryKeys[normalized] ?? categoryKeys[normalized.toLowerCase()];
    return key ? (lang === "hi" ? hi[key] : en[key]) : normalized;
  }, [lang]);
  const formatNumber = useCallback((value: number) => new Intl.NumberFormat(lang === "hi" ? "hi-IN" : "en-IN").format(value), [lang]);
  const formatDate = useCallback((value: Date | string | number) =>
    new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)), [lang]);
  const value = useMemo(() => ({ lang, setLang, t, categoryLabel, formatNumber, formatDate, translateText }), [lang, setLang, t, categoryLabel, formatNumber, formatDate, translateText]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
