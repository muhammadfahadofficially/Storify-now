"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { FileText, SlidersHorizontal, Sparkles, Star } from "lucide-react";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { purchaseButtonCss } from "@/lib/storefront/sections/product-detail-css";
import { useProductPurchase } from "./product-purchase";
import { QuantityStepper, QuoteButton, QuotePrice } from "./product-purchase-rows";

export type ProductDetailsSection =
  | "description"
  | "reviews"
  | "overview"
  | "product-details";

/**
 * 2x2 Bento Card Switcher (replaces horizontal scroll tabs):
 * Description (default), Reviews, Overview, Product Details.
 * Clean rounded cards with smooth Motion active highlight, zero top divider line,
 * and tight spacing under the points/protection line.
 */
export function ProductSectionTabs({
  sectionTargets,
}: {
  sectionTargets: { specifications: boolean; reviews: boolean };
}) {
  const {
    product,
    detail,
    tf,
    formatDisplayPrice,
    displayedPrice,
    quoteOnly,
    cartButtonText,
    buyButtonText,
    purchaseShut,
    handleAddToCart,
    handleBuyNow,
  } = useProductPurchase();
  const { visibility: vis, style: sty } = detail;
  const homeRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const [stuck, setStuck] = useState(false);
  const [released, setReleased] = useState(false);
  const [activeSection, setActiveSection] =
    useState<ProductDetailsSection>("description");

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

    setShown(descEl, tab === "description");
    setShown(reviewsEl, tab === "reviews");
    setShown(overviewEl, tab === "overview");
    setShown(detailsEl, tab === "product-details");
    setShown(inlineSpecEl, tab === "product-details");
    setShown(standaloneSpecEl, tab === "product-details");

    window.dispatchEvent(
      new CustomEvent("storify:product-tab-change", { detail: { tab } }),
    );
  }, []);

  // Sync DOM panel visibility whenever activeSection changes (and on initial mount -> Description)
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
        detailObj?.tab === "description" ||
        detailObj?.tab === "reviews" ||
        detailObj?.tab === "overview" ||
        detailObj?.tab === "product-details"
      ) {
        setActiveSection(detailObj.tab);
      }
    };
    window.addEventListener("storify:select-product-tab", onSelectTab);
    return () => {
      window.removeEventListener("storify:select-product-tab", onSelectTab);
    };
  }, [sectionTargets.reviews]);

  // Sticky pinning on desktop only (on mobile keep the 2x2 Bento switcher clean inline without clutter)
  useEffect(() => {
    const home = homeRef.current;
    const bar = barRef.current;
    if (!home || !bar) return;

    let frame = 0;
    let lastStuck = false;
    let lastReleased = false;
    let lastTop = -1;
    let lastLeft = -1;
    let lastWidth = -1;
    const cachedMarginX = parseFloat(getComputedStyle(bar).marginLeft) || 0;

    const update = () => {
      frame = 0;
      const isMobileViewport = window.innerWidth < 1024;
      if (isMobileViewport) {
        if (lastStuck) {
          home.style.height = "";
          bar.style.position = "";
          bar.style.top = "";
          bar.style.left = "";
          bar.style.width = "";
          lastStuck = false;
          setStuck(false);
        }
        if (lastReleased) {
          lastReleased = false;
          setReleased(false);
        }
        return;
      }

      const header = document.querySelector<HTMLElement>("[data-sticky-header]");
      const headerRect = header?.getBoundingClientRect();
      const offset =
        headerRect && headerRect.bottom > 4
          ? Math.round(headerRect.bottom) + 6
          : 8;
      const homeRect = home.getBoundingClientRect();
      const barHeight = bar.offsetHeight;
      const isStuck = homeRect.top <= offset;
      const reviewsEl = document.getElementById("reviews");
      const bound =
        reviewsEl && reviewsEl.offsetParent !== null
          ? reviewsEl
          : home.closest("section");
      const isReleased = Boolean(
        isStuck &&
          bound &&
          bound.getBoundingClientRect().bottom <= offset + barHeight,
      );

      if (isStuck) {
        const nextLeft = Math.round(homeRect.left);
        const nextWidth = Math.round(homeRect.width - 2 * cachedMarginX);
        if (!lastStuck) {
          home.style.height = `${barHeight}px`;
          bar.style.position = "fixed";
        }
        if (offset !== lastTop) {
          bar.style.top = `${offset}px`;
          lastTop = offset;
        }
        if (nextLeft !== lastLeft) {
          bar.style.left = `${nextLeft}px`;
          lastLeft = nextLeft;
        }
        if (nextWidth !== lastWidth) {
          bar.style.width = `${nextWidth}px`;
          lastWidth = nextWidth;
        }
      } else if (lastStuck) {
        home.style.height = "";
        bar.style.position = "";
        bar.style.top = "";
        bar.style.left = "";
        bar.style.width = "";
        lastTop = -1;
        lastLeft = -1;
        lastWidth = -1;
      }

      const nextStuck = isStuck && !isReleased;
      if (nextStuck !== lastStuck) {
        lastStuck = isStuck;
        setStuck(nextStuck);
      } else {
        lastStuck = isStuck;
      }
      if (isReleased !== lastReleased) {
        lastReleased = isReleased;
        setReleased(isReleased);
      }
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const selectTab = (target: ProductDetailsSection) => {
    setActiveSection(target);
    applyTabVisibility(target);
  };

  const sectionTabs: {
    id: ProductDetailsSection;
    label: string;
    icon: typeof FileText;
  }[] = [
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
    {
      id: "overview",
      label: tf("product.overview", "Overview"),
      icon: Sparkles,
    },
    {
      id: "product-details",
      label: tf("product.productDetails", "Product Details"),
      icon: SlidersHorizontal,
    },
  ];

  return (
    <div ref={homeRef} className="mb-3">
      <div
        ref={barRef}
        className={cn(
          "z-30 border-0 bg-transparent shadow-none transition-[top,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          released && "pointer-events-none -translate-y-full opacity-0",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3 transition-[padding] duration-300",
            stuck ? "py-2" : "py-1",
          )}
        >
          <div
            inert={!stuck}
            className={cn(
              "hidden min-w-0 flex-1 items-center gap-3 transition-all duration-300 lg:flex",
              stuck
                ? "translate-x-0 opacity-100"
                : "pointer-events-none -translate-x-3 opacity-0",
            )}
          >
            <span className="relative hidden h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-muted lg:block">
              <AppImage
                src={product.previewImage}
                alt=""
                fill
                sizes="40px"
                className="object-contain"
              />
            </span>
            <span className="hidden min-w-0 truncate text-sm font-semibold text-foreground lg:block">
              {product.name}
            </span>
          </div>

          {/* 2x2 Bento Card Grid Switcher (zero horizontal scroll, zero top line) */}
          <nav
            role="tablist"
            aria-label="Product sections"
            className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4 lg:w-auto"
          >
            {sectionTabs.map(({ id, label, icon: Icon }) => {
              const isActive = activeSection === id;
              const badgeCount =
                id === "reviews" && (product.reviewCount ?? 0) > 0
                  ? product.reviewCount
                  : null;
              return (
                <button
                  key={`bento-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectTab(id)}
                  className={cn(
                    "relative flex items-center justify-center gap-2 overflow-hidden rounded-2xl px-3.5 py-2.5 text-[12.5px] font-semibold tracking-tight transition-colors active:scale-[0.97]",
                    isActive
                      ? "text-background"
                      : "bg-foreground/[0.045] text-foreground/80 hover:bg-foreground/[0.08] dark:bg-white/[0.05] dark:text-foreground/85 dark:hover:bg-white/[0.09]",
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="pdp-section-bento-active"
                      transition={{ type: "spring", stiffness: 440, damping: 32 }}
                      className="absolute inset-0 rounded-2xl bg-foreground shadow-sm"
                    />
                  ) : null}
                  <Icon
                    className={cn(
                      "relative z-10 h-3.5 w-3.5 shrink-0",
                      isActive ? "opacity-95" : "opacity-65",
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
          </nav>

          <div
            inert={!stuck}
            className={cn(
              "hidden min-w-0 flex-1 items-center justify-end gap-2.5 transition-all duration-300 lg:flex",
              stuck
                ? "translate-x-0 opacity-100"
                : "pointer-events-none translate-x-3 opacity-0",
            )}
          >
            {quoteOnly ? (
              <QuotePrice className="hidden text-base font-bold text-foreground lg:block" />
            ) : (
              <span className="hidden text-base font-bold text-foreground lg:block">
                {formatDisplayPrice(displayedPrice)}
              </span>
            )}
            {quoteOnly ? (
              <QuoteButton
                className="hidden h-9 px-4 text-xs font-bold lg:inline-flex"
                style={{ borderRadius: sty.cartRadius }}
              />
            ) : (
              <>
                {vis.quantity ? <QuantityStepper compact /> : null}
                {sty.actions === "buy" ? (
                  <Button
                    size="sm"
                    className="hidden h-9 px-4 text-xs font-bold lg:inline-flex"
                    style={purchaseButtonCss(sty, "buy", "compact")}
                    onClick={handleBuyNow}
                    disabled={purchaseShut}
                  >
                    {buyButtonText}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="hidden h-9 bg-store-secondary px-4 text-xs font-bold text-store-on-secondary hover:bg-store-secondary/90 lg:inline-flex"
                    style={purchaseButtonCss(sty, "cart", "compact")}
                    onClick={handleAddToCart}
                    disabled={purchaseShut}
                  >
                    {cartButtonText}
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
