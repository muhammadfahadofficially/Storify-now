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
  ShoppingBag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSwatchColor, isColorOptionName } from "@/lib/products/color-swatch";
import { dispatchCartFlyEvent } from "@/components/layout/cart-fly-animator";
import { useProductPurchase } from "./product-purchase";
import { QuoteButton } from "./product-purchase-rows";

/**
 * Interactive "Slide to Buy Now" control with live animated shimmer + pulsing chevrons.
 */
function SlideToBuyControl({
  label,
  disabled,
  loading,
  onConfirm,
}: {
  label: string;
  disabled: boolean;
  loading: boolean;
  onConfirm: () => boolean | Promise<boolean>;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0); // 0..1
  const [dragging, setDragging] = useState(false);
  const [completed, setCompleted] = useState(false);
  const startXRef = useRef(0);
  const startProgressRef = useRef(0);
  const maxTravelRef = useRef(1);
  const pointerIdRef = useRef<number | null>(null);

  const confirm = async () => {
    const confirmed = await onConfirm();
    if (confirmed) {
      setProgress(1);
      setCompleted(true);
    } else {
      setProgress(0);
      setCompleted(false);
    }
  };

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
    if (
      !(e.target instanceof Element) ||
      !e.target.closest("[data-slide-thumb]")
    ) {
      return;
    }
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const thumbSize = 38;
    maxTravelRef.current = Math.max(1, rect.width - thumbSize - 6);
    startXRef.current = e.clientX;
    startProgressRef.current = progress;
    pointerIdRef.current = e.pointerId;
    track.setPointerCapture(e.pointerId);
    setDragging(true);
    setProgress(startProgressRef.current);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerIdRef.current !== e.pointerId) return;
    const dx = Math.max(0, e.clientX - startXRef.current);
    const next = Math.min(
      1,
      startProgressRef.current + dx / maxTravelRef.current,
    );
    setProgress(next);
  };

  const finishDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerIdRef.current !== e.pointerId) return;
    const track = trackRef.current;
    if (track?.hasPointerCapture(e.pointerId)) {
      track.releasePointerCapture(e.pointerId);
    }
    pointerIdRef.current = null;
    setDragging(false);

    const finalProgress = Math.min(
      1,
      startProgressRef.current +
        Math.max(0, e.clientX - startXRef.current) / maxTravelRef.current,
    );
    if (finalProgress >= 0.7) {
      setProgress(finalProgress);
      void confirm();
    } else {
      setProgress(0);
    }
  };

  const cancelDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerIdRef.current !== e.pointerId) return;
    const track = trackRef.current;
    if (track?.hasPointerCapture(e.pointerId)) {
      track.releasePointerCapture(e.pointerId);
    }
    pointerIdRef.current = null;
    setDragging(false);
    setProgress(0);
  };

  const travelPx = `${progress * maxTravelRef.current}px`;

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
      onPointerCancel={cancelDrag}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !disabled && !loading) {
          e.preventDefault();
          setProgress(0);
          void confirm();
        }
      }}
      className={cn(
        "relative flex h-11 flex-1 select-none items-center overflow-hidden rounded-full border border-primary/30 bg-primary/15 px-1 touch-none",
        disabled && "opacity-50",
      )}
    >
      {/* Live animated shimmer sweep across track */}
      {!disabled && !loading && (
        <span
          aria-hidden="true"
          className="storify-slide-shimmer pointer-events-none absolute inset-0"
        />
      )}

      {/* Dynamic progress fill behind thumb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-primary/85 transition-[width] duration-150"
        style={{
          width: dragging
            ? `${42 + progress * maxTravelRef.current}px`
            : completed
              ? "100%"
              : "0%",
          transition: dragging ? "none" : "width 240ms cubic-bezier(0.22,1,0.36,1)",
        }}
      />

      {/* Centered live label + animated chevrons */}
      <div
        className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-1.5 pl-10 pr-3 transition-opacity duration-200"
        style={{ opacity: Math.max(0.15, 1 - progress * 1.15) }}
      >
        <span className="truncate text-[13px] font-extrabold tracking-tight text-foreground">
          {loading ? "Processing..." : label}
        </span>
        {!loading && (
          <span className="inline-flex items-center -space-x-1.5 text-primary">
            <ChevronRight className="storify-chevron-pulse-1 h-3.5 w-3.5" />
            <ChevronRight className="storify-chevron-pulse-2 h-3.5 w-3.5" />
            <ChevronRight className="storify-chevron-pulse-3 h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {/* Draggable Glowing Thumb */}
      <div
        data-slide-thumb=""
        className="relative z-20 flex h-[38px] w-[38px] shrink-0 cursor-grab items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_4px_14px_rgba(0,0,0,0.22)] active:cursor-grabbing"
        style={{
          position: "absolute",
          left: 3,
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
          <ChevronRight className="h-4 w-4" strokeWidth={2.75} />
        )}
      </div>
    </div>
  );
}

type SpecStep =
  | { kind: "option"; index: number; name: string; values: { value: string; colorCode?: string }[] }
  | { kind: "quantity"; name: string };

/**
 * Floating 2-Tier Mobile Product Purchase Dock (Storify v3.2.7).
 *
 * - Replaces the bottom navigation bar on mobile Product Pages.
 * - Tier 1 (Top Single-Line Glass Pill): Pre-selected Specifications & Quantity
 *   stepping cleanly one-by-one (Color -> Size/Storage -> Quantity).
 * - Tier 2 (Bottom Single-Line Glass Pill):
 *   - Left: Circular Add-to-Cart Icon button (spinner -> emerald-green checkmark
 *     circle + live fly-to-header animation to Header Box 3).
 *   - Right: Live-animated interactive "Slide to Buy Now" control.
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
    buyButtonText,
    purchaseShut,
    isAddingToCart,
    isBuyingNow,
    handleAddToCart,
    handleBuyNow,
    selectedImage,
  } = useProductPurchase();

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

  // Ensure every product option has its default first value pre-selected automatically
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
    const added = await handleAddToCart();
    if (!added) return;
    setJustAdded(true);
    if (rect) {
      const activeMedia = product.media[selectedImage];
      const imgUrl =
        activeMedia?.type === "image"
          ? activeMedia.url
          : activeMedia?.thumbnailUrl || product.previewImage;
      dispatchCartFlyEvent({
        startX: rect.left + rect.width / 2,
        startY: rect.top + rect.height / 2,
        imageUrl: imgUrl,
      });
    }
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  const glassPillClass =
    "border border-border/55 bg-background/82 shadow-[0_8px_28px_rgba(15,23,42,0.14)] backdrop-blur-xl dark:border-white/12 dark:bg-background/78 dark:shadow-[0_10px_32px_rgba(0,0,0,0.45)]";

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-1 xl:hidden"
    >
      <div className="pointer-events-auto mx-auto flex max-w-md flex-col gap-2">
        {/* TIER 1: Single-line Step-by-Step Pre-Selected Specifications + Quantity Pill */}
        {activeStep ? (
          <div
            className={cn(
              "flex h-11 items-center gap-1.5 rounded-full px-2",
              glassPillClass,
            )}
          >
            {steps.length > 1 ? (
              <button
                type="button"
                onClick={() => goStep(-1)}
                aria-label="Previous specification"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground active:scale-90"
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
                      : { opacity: 0, y: stepDir > 0 ? 12 : -12 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: stepDir > 0 ? -12 : 12 }
                  }
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex w-full min-w-0 items-center gap-2"
                >
                  <span className="shrink-0 rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-bold text-primary">
                    {activeStep.name}
                  </span>

                  {activeStep.kind === "option" ? (
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-all active:scale-95",
                              selected
                                ? "bg-primary text-primary-foreground shadow-sm"
                                : "bg-foreground/[0.06] text-foreground hover:bg-foreground/12",
                            )}
                          >
                            {swatch ? (
                              <span
                                className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                                style={{ backgroundColor: swatch }}
                              />
                            ) : null}
                            <span className="max-w-[84px] truncate">
                              {val.value}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-1 items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1 rounded-full bg-foreground/[0.06] p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity(Math.max(quantityMin, quantity - quantityStep))
                          }
                          disabled={quantity <= quantityMin}
                          aria-label="Decrease quantity"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-background text-foreground shadow-xs transition active:scale-90 disabled:opacity-35"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-6 text-center text-xs font-extrabold tabular-nums text-foreground">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity(Math.min(quantityMax, quantity + quantityStep))
                          }
                          disabled={quantity + quantityStep > quantityMax}
                          aria-label="Increase quantity"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-background text-foreground shadow-xs transition active:scale-90 disabled:opacity-35"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="truncate text-xs font-bold tabular-nums text-foreground">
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
                aria-label="Next specification"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground active:scale-90"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        ) : null}

        {/* TIER 2: Single-line Circular Add-to-Cart Icon + Slide-to-Buy-Now Pill */}
        <div
          className={cn(
            "flex items-center gap-2 rounded-full p-1.5",
            glassPillClass,
          )}
        >
          {quoteOnly ? (
            <QuoteButton className="h-11 w-full rounded-full text-sm font-bold" />
          ) : (
            <>
              {/* Circular Add-to-Cart Icon Button (Spinner -> Emerald Green Checkmark Circle) */}
              {detail.style.actions !== "buy" ? (
                <motion.button
                  ref={cartBtnRef}
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                  onClick={() => void onCircleAddToCart()}
                  disabled={purchaseShut || isAddingToCart}
                  aria-label="Add to cart"
                  className={cn(
                    "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-md transition-colors duration-300 disabled:opacity-45",
                    justAdded
                      ? "bg-emerald-500 text-white shadow-[0_4px_16px_rgba(16,185,129,0.45)]"
                      : "bg-foreground text-background hover:bg-foreground/90",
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
                        animate={{ scale: 1.05, rotate: 0, opacity: 1 }}
                        exit={{ scale: 0.6, opacity: 0 }}
                        transition={{ type: "spring", stiffness: 520, damping: 24 }}
                      >
                        <Check className="h-5 w-5" strokeWidth={3} />
                      </motion.span>
                    ) : (
                      <motion.span
                        key="bag"
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.7, opacity: 0 }}
                        transition={{ duration: 0.16 }}
                      >
                        <ShoppingBag className="h-5 w-5" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              ) : null}

              {/* Live Animated Slide-to-Buy-Now Track */}
              {detail.style.actions !== "cart" ? (
                <SlideToBuyControl
                  label={`Slide to ${buyButtonText || "Buy Now"}`}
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
