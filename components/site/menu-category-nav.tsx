"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

type CategoryNavItem = {
  id: number;
  name: string;
  slug: string;
};

function sectionId(slug: string): string {
  return `category-${slug}`;
}

export function MenuCategoryNav({ categories }: { categories: CategoryNavItem[] }) {
  const [activeSlug, setActiveSlug] = useState(categories[0]?.slug ?? "");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (categories.length === 0) return;

    const elements = categories
      .map((category) => document.getElementById(sectionId(category.slug)))
      .filter((el): el is HTMLElement => el instanceof HTMLElement);

    if (elements.length === 0) return;

    const onHashChange = () => {
      const hash = window.location.hash.replace("#", "");
      const match = categories.find((category) => sectionId(category.slug) === hash);
      if (match) setActiveSlug(match.slug);
    };

    window.addEventListener("hashchange", onHashChange);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (!visible) return;
        const match = categories.find((category) => sectionId(category.slug) === visible.target.id);
        if (match) setActiveSlug(match.slug);
      },
      // Favor the section near the top of the viewport for natural scroll tracking.
      { rootMargin: "-20% 0px -60% 0px", threshold: 0 },
    );

    for (const element of elements) observer.observe(element);

    return () => {
      window.removeEventListener("hashchange", onHashChange);
      observer.disconnect();
    };
  }, [categories]);

  if (categories.length === 0) return null;

  function scrollToCategory(event: React.MouseEvent<HTMLAnchorElement>, slug: string) {
    setActiveSlug(slug);
    const target = document.getElementById(sectionId(slug));
    if (!target) return;
    event.preventDefault();
    if (typeof target.scrollIntoView === "function") {
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
    window.history.replaceState(null, "", `#${sectionId(slug)}`);
  }

  return (
    <nav aria-label="Menu categories" className="sticky top-16 z-30 border-b border-border bg-background">
      <ul className="-mb-px flex gap-2 overflow-x-auto pb-px sm:gap-4">
        {categories.map((category) => {
          const isActive = category.slug === activeSlug;
          return (
            <li key={category.id} className="shrink-0">
              <a
                href={`#${sectionId(category.slug)}`}
                onClick={(event) => scrollToCategory(event, category.slug)}
                aria-current={isActive ? "location" : undefined}
                className={`relative inline-flex min-h-11 items-center px-1 py-3 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{category.name}</span>
                {isActive ? (
                  reduceMotion ? (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />
                  ) : (
                    <motion.span
                      layoutId="menu-category-indicator"
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary"
                      transition={{ type: "spring", stiffness: 420, damping: 26 }}
                    />
                  )
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
