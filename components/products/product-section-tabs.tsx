"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
 * Horizontal 4-tab selector: Description (default) -> Reviews -> Overview -> Product Details.
 * Selecting a tab reveals ONLY that section (by default Description is shown).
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
    // Re-apply once after hydration/suspense settles in case #reviews mounts slightly later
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

  // Sticky pinning synced with storefront header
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
      const header = document.querySelector<HTMLElement>("[data-sticky-header]");
      const headerRect = header?.getBoundingClientRect();
      const isMobileViewport = window.innerWidth < 1024;
      const mobileHeaderHidden =
        isMobileViewport &&
        header?.getAttribute("data-mobile-header-visible") === "false";
      const offset =
        !mobileHeaderHidden && headerRect && headerRect.bottom > 4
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
    const headerEl = document.querySelector<HTMLElement>("[data-sticky-header]");
    const observer =
      headerEl && typeof MutationObserver !== "undefined"
        ? new MutationObserver(schedule)
        : null;
    observer?.observe(headerEl!, {
      attributes: true,
      attributeFilter: ["data-mobile-header-visible", "style", "class"],
    });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const selectTab = (target: ProductDetailsSection) => {
    setActiveSection(target);
    applyTabVisibility(target);
  };

  // Requested order: 1. Description (default), 2. Reviews, 3. Overview, 4. Product Details
  const sectionTabs: { id: ProductDetailsSection; label: string }[] = [
    { id: "description", label: tf("product.description", "Description") },
    ...(sectionTargets.reviews
      ? [{ id: "reviews" as const, label: tf("product.reviews", "Reviews") }]
      : []),
    { id: "overview", label: tf("product.overview", "Overview") },
    {
      id: "product-details",
      label: tf("product.productDetails", "Product Details"),
    },
  ];

  return (
    <div ref={homeRef} className="mb-4">
      <div
        ref={barRef}
        className={cn(
          "z-30 -mx-4 border-none bg-transparent px-3 shadow-none transition-[top,transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          released && "pointer-events-none -translate-y-full opacity-0",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-3 transition-[padding] duration-300",
            stuck ? "py-2" : "py-3",
          )}
        >
          <div
            inert={!stuck}
            className={cn(
              "hidden min-w-0 flex-1 items-center gap-3 transition-all duration-300 sm:flex",
              stuck
                ? "translate-x-0 opacity-100"
                : "pointer-events-none -translate-x-3 opacity-0",
            )}
          >
            <span className="relative hidden h-11 w-11 shrink-0 overflow-hidden rounded-md bg-muted sm:block">
              <AppImage
                src={product.previewImage}
                alt=""
                fill
                sizes="44px"
                className="object-contain"
              />
            </span>
            <span className="hidden min-w-0 truncate text-sm font-semibold text-foreground md:block">
              {product.name}
            </span>
          </div>

          <nav
            role="tablist"
            aria-label="Product sections"
            className={cn(
              "flex w-full shrink-0 flex-nowrap items-center justify-start gap-2 overflow-x-auto px-1 py-0.5 font-semibold [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-all duration-300 sm:w-auto sm:justify-center sm:gap-2.5",
              stuck ? "text-xs" : "text-[13px]",
            )}
          >
            {sectionTabs.map(({ id, label }) => {
              const isActive = activeSection === id;
              return (
                <button
                  key={`minimal-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectTab(id)}
                  className={cn(
                    "inline-flex h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full border px-3.5 backdrop-blur-xl transition-all active:scale-95",
                    isActive
                      ? "border-foreground/15 bg-foreground text-background shadow-sm"
                      : "border-black/10 bg-white/75 text-foreground/80 shadow-xs hover:bg-white/95 dark:border-white/15 dark:bg-black/55 dark:text-foreground/85 dark:hover:bg-black/75",
                  )}
                >
                  {label}
                  {id === "reviews" && (product.reviewCount ?? 0) > 0
                    ? ` (${product.reviewCount})`
                    : ""}
                </button>
              );
            })}
          </nav>

          <div
            inert={!stuck}
            className={cn(
              "hidden min-w-0 flex-1 items-center justify-end gap-2.5 transition-all duration-300 sm:flex",
              stuck
                ? "translate-x-0 opacity-100"
                : "pointer-events-none translate-x-3 opacity-0",
            )}
          >
            {quoteOnly ? (
              <QuotePrice className="hidden text-base font-bold text-foreground sm:block" />
            ) : (
              <span className="hidden text-base font-bold text-foreground sm:block">
                {formatDisplayPrice(displayedPrice)}
              </span>
            )}
            {quoteOnly ? (
              <QuoteButton
                className="hidden h-9 px-4 text-xs font-bold sm:inline-flex"
                style={{ borderRadius: sty.cartRadius }}
              />
            ) : (
              <>
                {vis.quantity ? <QuantityStepper compact /> : null}
                {sty.actions === "buy" ? (
                  <Button
                    size="sm"
                    className="hidden h-9 px-4 text-xs font-bold sm:inline-flex"
                    style={purchaseButtonCss(sty, "buy", "compact")}
                    onClick={handleBuyNow}
                    disabled={purchaseShut}
                  >
                    {buyButtonText}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="hidden h-9 bg-store-secondary px-4 text-xs font-bold text-store-on-secondary hover:bg-store-secondary/90 sm:inline-flex"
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
