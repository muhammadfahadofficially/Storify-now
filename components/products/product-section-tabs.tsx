"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  SlidersHorizontal,
  Star,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useProductPurchase } from "./product-purchase";

export type ProductDetailsSection =
  | "overview"
  | "product-details"
  | "description"
  | "reviews";

/**
 * Center-focused horizontal carousel switcher (Overview -> Product Details -> Description -> Reviews)
 * with website primary-color animated gradient on the active tab, zero divider lines,
 * and instant zero-gap panel alignment (including Reviews).
 */
export function ProductSectionTabs({
  sectionTargets,
}: {
  sectionTargets: { specifications: boolean; reviews: boolean };
}) {
  const { product, tf } = useProductPurchase();
  const homeRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Partial<Record<ProductDetailsSection, HTMLButtonElement | null>>>({});

  const [activeSection, setActiveSection] =
    useState<ProductDetailsSection>("overview");

  // Requested order: Overview -> Product Details -> Description -> Reviews
  const sectionTabs: {
    id: ProductDetailsSection;
    label: string;
    icon: typeof Layers;
  }[] = [
    {
      id: "overview",
      label: tf("product.overview", "Overview"),
      icon: Layers,
    },
    {
      id: "product-details",
      label: tf("product.productDetails", "Product Details"),
      icon: SlidersHorizontal,
    },
    {
      id: "description",
      label: tf("product.description", "Description"),
      icon: FileText,
    },
    ...(sectionTargets.reviews
      ? [
          {
            id: "reviews" as const,
            label: tf("product.reviews", "Reviews"),
            icon: Star,
          },
        ]
      : []),
  ];

  const centerTabInView = useCallback((tab: ProductDetailsSection) => {
    const scroller = scrollerRef.current;
    const btn = tabRefs.current[tab];
    if (!scroller || !btn) return;
    const targetLeft =
      btn.offsetLeft - scroller.clientWidth / 2 + btn.clientWidth / 2;
    scroller.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
  }, []);

  const applyTabVisibility = useCallback((tab: ProductDetailsSection) => {
    const page = homeRef.current?.closest("section");
    const descEl = page?.querySelector<HTMLElement>('[data-section="description"]');
    const overviewEl = page?.querySelector<HTMLElement>('[data-section="overview"]');
    const detailsEl = page?.querySelector<HTMLElement>(
      '[data-section="product-details"]',
    );
    const inlineSpecEl = page?.querySelector<HTMLElement>(
      '[data-section="specifications"]',
    );
    const standaloneSpecEl = document.getElementById("specifications");
    const reviewsEl = document.getElementById("reviews");

    const setShown = (el: HTMLElement | null | undefined, show: boolean) => {
      if (!el) return;
      if (show) {
        el.classList.remove("hidden");
        el.style.display = "";
      } else {
        el.classList.add("hidden");
        el.style.display = "none";
      }
    };

    setShown(overviewEl, tab === "overview");
    setShown(detailsEl, tab === "product-details");
    setShown(inlineSpecEl, tab === "product-details");
    setShown(standaloneSpecEl, tab === "product-details");
    setShown(descEl, tab === "description");
    setShown(reviewsEl, tab === "reviews");

    // Eliminate extra vertical gap above Reviews so it starts immediately just like Description
    if (page) {
      page.style.paddingBottom = tab === "reviews" ? "0px" : "";
    }
    if (reviewsEl) {
      reviewsEl.style.paddingTop = "0px";
      reviewsEl.style.marginTop = "0px";
    }

    window.dispatchEvent(
      new CustomEvent("storify:product-tab-change", { detail: { tab } }),
    );
  }, []);

  useEffect(() => {
    applyTabVisibility(activeSection);
    centerTabInView(activeSection);
    const t1 = window.setTimeout(() => applyTabVisibility(activeSection), 180);
    const t2 = window.setTimeout(() => applyTabVisibility(activeSection), 650);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [activeSection, applyTabVisibility, centerTabInView]);

  // Support deep-links (#reviews) and external tab-select events (e.g. clicking carousel rating pill)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash === "#reviews" && sectionTargets.reviews) {
      setActiveSection("reviews");
    }
    const onSelectTab = (e: Event) => {
      const detailObj = (e as CustomEvent<{ tab?: ProductDetailsSection }>).detail;
      if (
        detailObj?.tab === "overview" ||
        detailObj?.tab === "product-details" ||
        detailObj?.tab === "description" ||
        detailObj?.tab === "reviews"
      ) {
        setActiveSection(detailObj.tab);
      }
    };
    window.addEventListener("storify:select-product-tab", onSelectTab);
    return () => {
      window.removeEventListener("storify:select-product-tab", onSelectTab);
    };
  }, [sectionTargets.reviews]);

  const selectTab = (target: ProductDetailsSection) => {
    setActiveSection(target);
    applyTabVisibility(target);
    centerTabInView(target);
  };

  const stepTab = (dir: -1 | 1) => {
    const idx = sectionTabs.findIndex((t) => t.id === activeSection);
    if (idx < 0 || sectionTabs.length <= 1) return;
    const nextIdx = (idx + dir + sectionTabs.length) % sectionTabs.length;
    selectTab(sectionTabs[nextIdx].id);
  };

  return (
    <div ref={homeRef} className="mb-2.5 border-0">
      <div className="flex w-full items-center gap-1 py-1">
        <button
          type="button"
          onClick={() => stepTab(-1)}
          aria-label="Previous section"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-foreground/70 transition hover:bg-foreground/10 hover:text-foreground active:scale-90"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          ref={scrollerRef}
          role="tablist"
          aria-label="Product sections"
          className="flex min-w-0 flex-1 snap-x snap-mandatory items-center gap-2 overflow-x-auto px-6 py-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:justify-center sm:px-2"
        >
          {sectionTabs.map(({ id, label, icon: Icon }) => {
            const isActive = activeSection === id;
            const badgeCount =
              id === "reviews" && (product.reviewCount ?? 0) > 0
                ? product.reviewCount
                : null;
            return (
              <button
                key={`pdp-center-tab-${id}`}
                ref={(el) => {
                  tabRefs.current[id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectTab(id)}
                className={cn(
                  "relative inline-flex h-9 shrink-0 snap-center items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full px-4 text-[12.5px] font-semibold tracking-tight transition-all duration-300 active:scale-95",
                  isActive
                    ? "scale-[1.03] text-white dark:text-neutral-950"
                    : "bg-foreground/[0.055] text-foreground/75 hover:bg-foreground/[0.1] hover:text-foreground dark:bg-white/[0.06]",
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="pdp-primary-gradient-tab"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="storify-primary-gradient-pill absolute inset-0 rounded-full shadow-[0_6px_18px_-4px_color-mix(in_srgb,var(--primary)_55%,transparent)]"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "relative z-10 h-3.5 w-3.5 shrink-0",
                    isActive ? "opacity-100" : "opacity-70",
                  )}
                  aria-hidden="true"
                />
                <span className="relative z-10">
                  {label}
                  {badgeCount ? ` (${badgeCount})` : ""}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => stepTab(1)}
          aria-label="Next section"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-foreground/70 transition hover:bg-foreground/10 hover:text-foreground active:scale-90"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
