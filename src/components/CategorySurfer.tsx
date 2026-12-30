"use client";

import { useEffect, useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";
import { useLanguage } from "@/i18n/useLanguage";

type Props = { categories: string[]; activeCategory: string; onSelect: (category: string) => void };

function categoryTabId(category: string): string {
  const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return "category-tab-" + (slug || "all");
}

export default function CategorySurfer({ categories, activeCategory, onSelect }: Props) {
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const { categoryLabel, t } = useLanguage();
  const railCategories = useMemo(
    () => categories.includes("All") ? categories : ["All", ...categories],
    [categories],
  );

  useEffect(() => {
    const activeButton = buttonRefs.current.get(activeCategory);
    if (!activeButton) return;
    activeButton.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, [activeCategory]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    if (event.key === "ArrowDown") nextIndex = Math.min(index + 1, railCategories.length - 1);
    else if (event.key === "ArrowUp") nextIndex = Math.max(index - 1, 0);
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = railCategories.length - 1;
    else return;

    event.preventDefault();
    const nextCategory = railCategories[nextIndex];
    onSelect(nextCategory);
    requestAnimationFrame(() => buttonRefs.current.get(nextCategory)?.focus());
  };

  return (
    <nav id="catalogue-categories" aria-label={t("categoryNavigation")} className="category-surfer no-scrollbar">
      <div className="category-surfer__list" role="group" aria-label={t("categoryNavigation")} aria-orientation="vertical">
        {railCategories.map((category, index) => {
          const active = activeCategory === category;
          return (
            <button
              key={category}
              id={categoryTabId(category)}
              data-testid={"category-tab-" + category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}
              ref={(element) => {
                if (element) buttonRefs.current.set(category, element);
                else buttonRefs.current.delete(category);
              }}
              type="button"
              onClick={() => onSelect(category)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              aria-pressed={active}
              aria-current={active ? "page" : undefined}
              aria-controls="catalogue-category-panel"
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
