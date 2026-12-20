"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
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
 * Mobile-first 2×2 Bento Pill Grid (Overview, Product Details, Description, Reviews)
 * — all 4 sections are immediately visible on phones without horizontal scrolling,
 * zero divider lines, and animated primary-color active state (Storify v3.3.9).
 */
export function ProductSectionTabs({
  sectionTargets,
}: {
  sectionTargets: { specifications: boolean; reviews: boolean };
}) {
  const { product, tf } = useProductPurchase();
  const homeRef = useRef<HTMLDivElement | null>(null);

  const [activeSection, setActiveSection] =
    useState<ProductDetailsSection>("overview");

  // Order: Overview -> Product Details -> Description -> Reviews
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
    const t1 = window.setTimeout(() => applyTabVisibility(activeSection), 180);
    const t2 = window.setTimeout(() => applyTabVisibility(activeSection), 650);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [activeSection, applyTabVisibility]);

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
  };

  return (
    <div ref={homeRef} className="mb-4 border-0">
      <div
        role="tablist"
        aria-label="Product sections"
        className={cn(
          "grid grid-cols-2 gap-2 border-0 sm:gap-2.5",
          sectionTabs.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-4",
        )}
      >
        {sectionTabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeSection === id;
          const badgeCount =
            id === "reviews" && (product.reviewCount ?? 0) > 0
              ? product.reviewCount
              : null;
          return (
            <button
              key={`pdp-bento-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(id)}
              className={cn(
                "relative flex h-11 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl border-0 px-3 text-[12.5px] font-semibold tracking-tight transition-all duration-300 active:scale-[0.97]",
                isActive
                  ? "text-white shadow-[0_8px_22px_-6px_color-mix(in_srgb,var(--primary)_55%,transparent)] dark:text-neutral-950"
                  : "bg-foreground/[0.055] text-foreground/80 backdrop-blur-md hover:bg-foreground/[0.095] hover:text-foreground dark:bg-white/[0.065]",
              )}
            >
              {isActive ? (
                <motion.span
                  layoutId="pdp-primary-gradient-tab"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="storify-primary-gradient-pill absolute inset-0 rounded-2xl"
                />
              ) : null}
              <Icon
                className={cn(
                  "relative z-10 h-3.5 w-3.5 shrink-0",
                  isActive ? "opacity-100" : "text-primary opacity-85",
                )}
                aria-hidden="true"
              />
              <span className="relative z-10 truncate">
                {label}
                {badgeCount ? ` (${badgeCount})` : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
