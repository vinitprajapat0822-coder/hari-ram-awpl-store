"use client";

import { useEffect, useRef } from "react";
import { useLanguage } from "@/i18n/useLanguage";

type Props = { categories: string[]; activeCategory: string; onSelect: (category: string) => void };

export default function CategorySurfer({ categories, activeCategory, onSelect }: Props) {
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const { categoryLabel, t } = useLanguage();

  useEffect(() => {
    const activeButton = buttonRefs.current.get(activeCategory);
    const container = activeButton?.parentElement;
    if (!activeButton || !container) return;

    const verticalRail = window.matchMedia("(min-width: 761px)").matches;
    const containerRect = container.getBoundingClientRect();
    const buttonRect = activeButton.getBoundingClientRect();
    const manualReducedMotion = document.documentElement.dataset.reducedMotion === "true";
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches || manualReducedMotion ? "auto" : "smooth";
    if (verticalRail) {
      const targetTop = container.scrollTop + buttonRect.top - containerRect.top -
        (container.clientHeight - activeButton.offsetHeight) / 2;
      container.scrollTo({ top: Math.max(0, targetTop), left: container.scrollLeft, behavior });
    } else {
      const targetLeft = container.scrollLeft + buttonRect.left - containerRect.left -
        (container.clientWidth - activeButton.offsetWidth) / 2;
      container.scrollTo({ left: Math.max(0, targetLeft), top: container.scrollTop, behavior });
    }
  }, [activeCategory]);

  return (
    <nav id="catalogue-categories" aria-label={t("categoryNavigation")} className="category-surfer no-scrollbar">
      <div className="category-surfer__list" role="group" aria-label={t("categoryNavigation")}>
        {categories.map((category) => {
          const active = activeCategory === category;
          return (
            <button
              key={category}
              ref={(element) => {
                if (element) buttonRefs.current.set(category, element);
                else buttonRefs.current.delete(category);
              }}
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
      </div>
    </nav>
  );
}
