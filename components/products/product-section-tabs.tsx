"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { useProductPurchase } from "./product-purchase";

export type ProductDetailsSection =
  | "overview"
  | "product-details"
  | "description"
  | "reviews";

/**
 * Slim single-row marketplace section bar (Storify v3.3.10):
 * - Fits all 4 sections cleanly in one compact floating capsule on phones (no scroll, no 2x2 boxes, no divider lines).
 * - Smooth sliding primary-color pill indicator with crisp marketplace typography.
 */
export function ProductSectionTabs({
  sectionTargets,
}: {
  sectionTargets: { specifications: boolean; reviews: boolean };
}) {
  const { tf } = useProductPurchase();
  const [active, setActive] = useState<ProductDetailsSection>("overview");
  const homeRef = useRef<HTMLDivElement>(null);

  const sectionTabs: {
    id: ProductDetailsSection;
    label: string;
    mobileLabel: string;
  }[] = [
    {
      id: "overview",
      label: tf("product.overview", "Overview"),
      mobileLabel: tf("product.overview", "Overview"),
    },
    ...(sectionTargets.specifications
      ? [
          {
            id: "product-details" as const,
            label: tf("product.productDetails", "Product Details"),
            mobileLabel: tf("product.productDetails", "Details"),
          },
        ]
      : []),
    {
      id: "description",
      label: tf("product.description", "Description"),
      mobileLabel: tf("product.description", "Description"),
    },
    ...(sectionTargets.reviews
      ? [
          {
            id: "reviews" as const,
            label: tf("product.reviews", "Reviews"),
            mobileLabel: tf("product.reviews", "Reviews"),
          },
        ]
      : []),
  ];

  const applyTabVisibility = useCallback((tab: ProductDetailsSection) => {
    const page = homeRef.current?.closest("section");
    const descEl = page?.querySelector<HTMLElement>('[data-section="description"]');
    const overviewEl = page?.querySelector<HTMLElement>('[data-section="overview"]');
    const detailsEl = page?.querySelector<HTMLElement>('[data-section="product-details"]');
    const inlineSpecEl = page?.querySelector<HTMLElement>('[data-section="specifications"]');
    const specSectionEl = document.getElementById("specifications");
    const revEl = document.getElementById("reviews");

    const setShown = (el: HTMLElement | null | undefined, show: boolean) => {
      if (!el) return;
      el.style.display = show ? "" : "none";
      el.setAttribute("aria-hidden", show ? "false" : "true");
    };

    setShown(overviewEl, tab === "overview");
    setShown(detailsEl, tab === "product-details");
    setShown(inlineSpecEl, tab === "product-details");
    setShown(specSectionEl, tab === "product-details");
    setShown(descEl, tab === "description");
    setShown(revEl, tab === "reviews");

    window.dispatchEvent(
      new CustomEvent("storify:product-tab-change", { detail: { tab } }),
    );
  }, []);

  useEffect(() => {
    applyTabVisibility(active);
  }, [active, applyTabVisibility]);

  useEffect(() => {
    const page = homeRef.current?.closest("section");
    return () => {
      const descEl = page?.querySelector<HTMLElement>('[data-section="description"]');
      const overviewEl = page?.querySelector<HTMLElement>('[data-section="overview"]');
      const detailsEl = page?.querySelector<HTMLElement>('[data-section="product-details"]');
      const inlineSpecEl = page?.querySelector<HTMLElement>('[data-section="specifications"]');
      const specSectionEl = document.getElementById("specifications");
      const revEl = document.getElementById("reviews");
      for (const el of [overviewEl, detailsEl, inlineSpecEl, specSectionEl, descEl, revEl]) {
        if (!el) continue;
        el.style.display = "";
        el.removeAttribute("aria-hidden");
      }
    };
  }, []);

  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === "#reviews" && sectionTargets.reviews) {
        setActive("reviews");
      } else if (
        window.location.hash === "#specifications" &&
        sectionTargets.specifications
      ) {
        setActive("product-details");
      } else if (window.location.hash === "#description") {
        setActive("description");
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [sectionTargets.reviews, sectionTargets.specifications]);

  useEffect(() => {
    const onSelectTab = (event: Event) => {
      const tab = (event as CustomEvent<{ tab?: ProductDetailsSection }>).detail
        ?.tab;
      if (
        tab === "overview" ||
        tab === "description" ||
        (tab === "product-details" && sectionTargets.specifications) ||
        (tab === "reviews" && sectionTargets.reviews)
      ) {
        setActive(tab);
      }
    };
    window.addEventListener("storify:select-product-tab", onSelectTab);
    return () =>
      window.removeEventListener("storify:select-product-tab", onSelectTab);
  }, [sectionTargets.reviews, sectionTargets.specifications]);

  const handleSelect = (id: ProductDetailsSection) => {
    setActive(id);
  };

  return (
    <div ref={homeRef} className="mb-3 border-0">
      <div
        role="tablist"
        aria-label="Product sections"
        className={cn(
          "grid w-full items-center gap-1 rounded-full bg-foreground/[0.055] p-1 backdrop-blur-md dark:bg-white/[0.07]",
          sectionTabs.length === 2 && "grid-cols-2",
          sectionTabs.length === 3 && "grid-cols-3",
          sectionTabs.length >= 4 && "grid-cols-4",
        )}
      >
        {sectionTabs.map(({ id, label, mobileLabel }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelect(id)}
              className={cn(
                "relative flex h-9 w-full items-center justify-center rounded-full border-0 px-1.5 text-[12px] font-semibold tracking-tight transition-colors duration-200 focus-visible:outline-none sm:h-10 sm:px-3 sm:text-[13px]",
                isActive
                  ? "text-primary-foreground"
                  : "text-foreground/70 hover:text-foreground",
              )}
            >
              {isActive ? (
                <motion.span
                  layoutId="storify-pdp-section-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-primary shadow-[0_4px_12px_color-mix(in_srgb,var(--primary)_32%,transparent)]"
                />
              ) : null}
              <span className="relative z-10 truncate sm:hidden">
                {mobileLabel}
              </span>
              <span className="relative z-10 hidden truncate sm:inline">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
