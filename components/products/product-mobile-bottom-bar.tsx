"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Minus,
  Plus,
  ShoppingCart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSwatchColor, isColorOptionName } from "@/lib/products/color-swatch";
import { dispatchCartFlyEvent } from "@/components/layout/cart-fly-animator";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { useProductPurchase } from "./product-purchase";
import { QuoteButton } from "./product-purchase-rows";

/**
 * Pure frosted-glass capsule surface matching the 3-box floating mobile header.
 * Zero website primary color plastering — crisp, modern, translucent glass.
 */
const HEADER_MATCH_GLASS_CLASS =
  "border border-white/40 shadow-[0_8px_28px_rgba(15,23,42,0.12)] backdrop-blur-xl dark:border-white/14 dark:shadow-[0_10px_30px_rgba(0,0,0,0.42)]";

const HEADER_MATCH_GLASS_STYLE = {
  backgroundColor: "rgb(var(--glass-surface-rgb) / 86%)",
};

/**
 * Glassy "Swipe to Buy" control matching the Header's frosted glass aesthetic.
 * Zero primary-color fill; sleek live glass shimmer + pulsing chevrons + smooth drag thumb.
 */
function SwipeToBuyControl({
  label,
  disabled,
  loading,
  onConfirm,
}: {
  label: string;
  disabled: boolean;
  loading: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [completed, setCompleted] = useState(false);
  const startXRef = useRef(0);
  const maxTravelRef = useRef(1);
  const pointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!loading && completed) {
      const id = window.setTimeout(() => {
        setCompleted(false);
        setProgress(0);
      }, 900);
      return () => window.clearTimeout(id);
    }
  }, [loading, completed]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || loading || completed) return;
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const thumbSize = 42;
    maxTravelRef.current = Math.max(1, rect.width - thumbSize - 10);
    startXRef.current = e.clientX;
    pointerIdRef.current = e.pointerId;
    track.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerIdRef.current !== e.pointerId) return;
    const dx = Math.max(0, e.clientX - startXRef.current);
    setProgress(Math.min(1, dx / maxTravelRef.current));
  };

  const finishDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerIdRef.current !== e.pointerId) return;
    const track = trackRef.current;
    if (track?.hasPointerCapture(e.pointerId)) {
      track.releasePointerCapture(e.pointerId);
    }
    pointerIdRef.current = null;
    setDragging(false);

    if (progress >= 0.68) {
      setProgress(1);
      setCompleted(true);
      void onConfirm();
    } else {
      setProgress(0);
    }
  };

  const travelPx = `calc(${progress} * (100% - 52px))`;

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !disabled && !loading) {
          e.preventDefault();
          setProgress(1);
          setCompleted(true);
          void onConfirm();
        }
      }}
      style={HEADER_MATCH_GLASS_STYLE}
      className={cn(
        "relative flex h-[52px] flex-1 select-none items-center overflow-hidden rounded-full px-1.5 touch-none",
        HEADER_MATCH_GLASS_CLASS,
        disabled ? "opacity-50" : "cursor-grab active:cursor-grabbing",
      )}
    >
      {/* Subtle live glass light-sheen sweep */}
      {!disabled && !loading && (
        <span
          aria-hidden="true"
          className="storify-slide-shimmer pointer-events-none absolute inset-0"
        />
      )}

      {/* Soft translucent fill trail behind dragged thumb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-foreground/[0.12] dark:bg-white/15"
        style={{
          width: dragging
            ? `calc(46px + ${progress} * (100% - 46px))`
            : completed
              ? "100%"
              : "0%",
          transition: dragging ? "none" : "width 240ms cubic-bezier(0.22,1,0.36,1)",
        }}
      />

      {/* Centered text + live pulsing chevrons */}
      <div
        className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-1.5 pl-11 pr-3 transition-opacity duration-200"
        style={{ opacity: Math.max(0.18, 1 - progress * 1.15) }}
      >
        <span className="truncate text-[13.5px] font-bold tracking-tight text-foreground">
          {loading ? "Processing..." : label}
        </span>
        {!loading && (
          <span className="inline-flex items-center -space-x-1.5 text-foreground/75">
            <ChevronRight className="storify-chevron-pulse-1 h-3.5 w-3.5" />
            <ChevronRight className="storify-chevron-pulse-2 h-3.5 w-3.5" />
            <ChevronRight className="storify-chevron-pulse-3 h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {/* Frosted Glass Draggable Thumb */}
      <div
        className="relative z-20 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border border-white/50 bg-foreground text-background shadow-[0_4px_14px_rgba(0,0,0,0.2)] dark:border-white/20"
        style={{
          position: "absolute",
          left: 5,
          transform: `translateX(${travelPx})`,
          transition: dragging
            ? "none"
            : "transform 280ms cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : completed ? (
          <Check className="h-4 w-4" strokeWidth={2.75} />
        ) : (
          <ChevronRight className="h-4 w-4" strokeWidth={2.5} />
        )}
      </div>
    </div>
  );
}

type SpecStep =
  | { kind: "option"; index: number; name: string; values: { value: string; colorCode?: string }[] }
  | { kind: "quantity"; name: string };

/**
 * Clean, Lightweight, Header-Matching Mobile Product Dock (Storify v3.2.8).
 *
 * - Pure frosted glass matching the 3-box floating mobile header (zero loud primary color fills).
 * - Slim, feather-light Spec + Quantity strip hides cleanly on scroll-down and reveals on scroll-up.
 * - Main bottom row:
 *   - Left: Circular glassy normal `ShoppingCart` icon button (bounce + spinner -> emerald green
 *     checkmark circle + fly-to-header animation).
 *   - Right: Glassy live-animated "Swipe to Buy" capsule.
 */
export function ProductMobileBottomBar() {
  const reducedMotion = Boolean(useReducedMotion());
  const {
    product,
    detail,
    quoteOnly,
    selectedOptions,
    selectOptionValue,
    quantity,
    setQuantity,
    quantityMin,
    quantityStep,
    quantityMax,
    displayedPrice,
    formatDisplayPrice,
    purchaseShut,
    isAddingToCart,
    isBuyingNow,
    handleAddToCart,
    handleBuyNow,
    galleryMedia,
    activeImageIndex,
  } = useProductPurchase();

  // Slim spec pill hides automatically on scroll-down so the screen stays clean & airy
  const { visible: specsVisible } = useScrollReveal({
    enabled: true,
    showDelayMs: 0,
    hideDelayMs: 80,
  });

  const [stepIndex, setStepIndex] = useState(0);
  const [stepDir, setStepDir] = useState<1 | -1>(1);
  const [justAdded, setJustAdded] = useState(false);
  const cartBtnRef = useRef<HTMLButtonElement | null>(null);

  const steps: SpecStep[] = useMemo(() => {
    const list: SpecStep[] = [];
    const options = product.options || [];
    options.forEach((opt, idx) => {
      if (opt.values && opt.values.length > 0) {
        list.push({
          kind: "option",
          index: idx,
          name: opt.name,
          values: opt.values.map((v) => ({
            value: v.value,
            colorCode: v.colorCode,
          })),
        });
      }
    });
    if (!quoteOnly && detail.visibility.quantity) {
      list.push({ kind: "quantity", name: "Qty" });
    }
    return list;
  }, [product.options, quoteOnly, detail.visibility.quantity]);

  // Pre-select default first option values automatically so shoppers never hit a blocker
  useEffect(() => {
    const options = product.options || [];
    options.forEach((opt, idx) => {
      if (!selectedOptions[idx] && opt.values?.[0]?.value) {
        selectOptionValue(idx, opt.values[0].value);
      }
    });
  }, [product.options, selectedOptions, selectOptionValue]);

  const safeStepIndex =
    steps.length > 0 ? ((stepIndex % steps.length) + steps.length) % steps.length : 0;
  const activeStep = steps[safeStepIndex];

  const goStep = (dir: 1 | -1) => {
    if (steps.length <= 1) return;
    setStepDir(dir);
    setStepIndex((prev) => (prev + dir + steps.length) % steps.length);
  };

  const onCircleAddToCart = async () => {
    if (purchaseShut || isAddingToCart) return;
    const rect = cartBtnRef.current?.getBoundingClientRect();
    await handleAddToCart();
    setJustAdded(true);
    if (rect) {
      const activeMedia = galleryMedia[activeImageIndex];
      const imgUrl =
        activeMedia?.type === "image"
          ? activeMedia.url
          : activeMedia?.thumbnailUrl || product.images?.[0];
      dispatchCartFlyEvent({
        startX: rect.left + rect.width / 2,
        startY: rect.top + rect.height / 2,
        imageUrl: imgUrl,
      });
    }
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-1 xl:hidden">
      <div className="mx-auto flex max-w-md flex-col gap-1.5">
        {/* Ultra-slim floating Glass Spec + Qty strip (auto-hides cleanly on scroll down) */}
        {activeStep ? (
          <motion.div
            initial={false}
            animate={
              specsVisible
                ? { opacity: 1, y: 0, scale: 1 }
                : reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 18, scale: 0.96 }
            }
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={HEADER_MATCH_GLASS_STYLE}
            className={cn(
              "mx-auto flex h-9 w-full items-center gap-1 rounded-full px-1.5",
              HEADER_MATCH_GLASS_CLASS,
              specsVisible ? "pointer-events-auto" : "pointer-events-none",
            )}
          >
            {steps.length > 1 ? (
              <button
                type="button"
                onClick={() => goStep(-1)}
                aria-label="Previous option"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-foreground/65 transition hover:bg-foreground/10 hover:text-foreground active:scale-90"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            ) : null}

            <div className="relative flex min-w-0 flex-1 items-center overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activeStep.kind}-${activeStep.name}`}
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: stepDir > 0 ? 10 : -10 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: stepDir > 0 ? -10 : 10 }
                  }
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="flex w-full min-w-0 items-center gap-1.5"
                >
                  <span className="shrink-0 pl-1 text-[11px] font-semibold text-muted-foreground">
                    {activeStep.name}
                  </span>

                  {activeStep.kind === "option" ? (
                    <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {activeStep.values.map((val) => {
                        const selected =
                          selectedOptions[activeStep.index] === val.value;
                        const isColor = isColorOptionName(activeStep.name);
                        const swatch = isColor
                          ? getSwatchColor(val.value, val.colorCode)
                          : null;

                        return (
                          <button
                            key={val.value}
                            type="button"
                            onClick={() => {
                              selectOptionValue(activeStep.index, val.value);
                              if (steps.length > 1) {
                                window.setTimeout(() => goStep(1), 220);
                              }
                            }}
                            className={cn(
                              "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-all active:scale-95",
                              selected
                                ? "bg-foreground text-background shadow-xs"
                                : "bg-foreground/[0.06] text-foreground/85 hover:bg-foreground/12",
                            )}
                          >
                            {swatch ? (
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                                style={{ backgroundColor: swatch }}
                              />
                            ) : null}
                            <span className="max-w-[78px] truncate">
                              {val.value}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-1 items-center justify-between gap-2 pr-1">
                      <div className="inline-flex items-center gap-1 rounded-full bg-foreground/[0.06] p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity(Math.max(quantityMin, quantity - quantityStep))
                          }
                          disabled={quantity <= quantityMin}
                          aria-label="Decrease quantity"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-foreground transition active:scale-90 disabled:opacity-35"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-5 text-center text-[11px] font-bold tabular-nums text-foreground">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity(Math.min(quantityMax, quantity + quantityStep))
                          }
                          disabled={quantity + quantityStep > quantityMax}
                          aria-label="Increase quantity"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-background/90 text-foreground transition active:scale-90 disabled:opacity-35"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="truncate text-[11px] font-bold tabular-nums text-foreground">
                        {formatDisplayPrice(displayedPrice * quantity)}
                      </span>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {steps.length > 1 ? (
              <button
                type="button"
                onClick={() => goStep(1)}
                aria-label="Next option"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-foreground/65 transition hover:bg-foreground/10 hover:text-foreground active:scale-90"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </motion.div>
        ) : null}

        {/* Main Single-Line Floating Glass Row: Circular Cart Icon + Glassy "Swipe to Buy" */}
        <div className="pointer-events-auto flex w-full items-center gap-2">
          {quoteOnly ? (
            <QuoteButton className="h-[52px] w-full rounded-full text-sm font-bold" />
          ) : (
            <>
              {/* Circular Glassy Normal ShoppingCart Icon (matching Header Box 1 & 3) */}
              {detail.style.actions !== "buy" ? (
                <motion.button
                  ref={cartBtnRef}
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                  onClick={() => void onCircleAddToCart()}
                  disabled={purchaseShut || isAddingToCart}
                  aria-label="Add to cart"
                  style={justAdded ? undefined : HEADER_MATCH_GLASS_STYLE}
                  className={cn(
                    "relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full transition-colors duration-300 disabled:opacity-45",
                    justAdded
                      ? "bg-emerald-500 text-white shadow-[0_6px_22px_rgba(16,185,129,0.45)]"
                      : cn(HEADER_MATCH_GLASS_CLASS, "text-foreground"),
                  )}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {isAddingToCart ? (
                      <motion.span
                        key="loading"
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.6, opacity: 0 }}
                        transition={{ duration: 0.16 }}
                      >
                        <Loader2 className="h-5 w-5 animate-spin" />
                      </motion.span>
                    ) : justAdded ? (
                      <motion.span
                        key="check"
                        initial={{ scale: 0.4, rotate: -20, opacity: 0 }}
                        animate={{ scale: 1.08, rotate: 0, opacity: 1 }}
                        exit={{ scale: 0.6, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 520, damping: 24 }}
                      >
                        <Check className="h-5 w-5" strokeWidth={3} />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="cart"
                        initial={{ scale: 0.75, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.75, opacity: 0 }}
                        transition={{ duration: 0.16 }}
                      >
                        <ShoppingCart className="h-5 w-5" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              ) : null}

              {/* Glassy Live-Animated "Swipe to Buy" Capsule */}
              {detail.style.actions !== "cart" ? (
                <SwipeToBuyControl
                  label="Swipe to Buy"
                  disabled={purchaseShut}
                  loading={isBuyingNow}
                  onConfirm={handleBuyNow}
                />
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
