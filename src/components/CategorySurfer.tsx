"use client";

import { useEffect, useRef } from "react";
import { useLanguage } from "@/i18n/useLanguage";

type Props = { categories: string[]; activeCategory: string; onSelect: (category: string) => void };

export default function CategorySurfer({ categories, activeCategory, onSelect }: Props) {
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const { categoryLabel } = useLanguage();

  useEffect(() => {
    const activeButton = buttonRefs.current.get(activeCategory);
    const container = activeButton?.parentElement;
    if (!activeButton || !container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const containerRect = container.getBoundingClientRect();
    const buttonRect = activeButton.getBoundingClientRect();
    const targetLeft = container.scrollLeft + buttonRect.left - containerRect.left -
      (container.clientWidth - activeButton.offsetWidth) / 2;

    // Centre the active category horizontally without scrolling the page
    // vertically to reach a chip that sits below the hero section.
    container.scrollTo({
      left: Math.max(0, targetLeft),
      top: container.scrollTop,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }, [activeCategory]);

  return (
    <nav id="catalogue-categories" aria-label={useLanguage().t("categoryNavigation")} className="category-surfer no-scrollbar mb-5 flex scroll-mt-28 gap-2 overflow-x-auto pb-2">
      {categories.map((category) => {
        const active = activeCategory === category;
        return (
          <button
            key={category}
            ref={(element) => { if (element) buttonRefs.current.set(category, element); else buttonRefs.current.delete(category); }}
            type="button"
            onClick={() => onSelect(category)}
            aria-pressed={active}
            className={"category-chip category-surfer__chip focus-visible:amber" + (active ? " is-active" : "")}
          >
            {active && <span className="category-surfer__active-surface" aria-hidden="true" />}
            <span className="relative z-10">{categoryLabel(category)}</span>
          </button>
        );
      })}
    </nav>
  );
}
