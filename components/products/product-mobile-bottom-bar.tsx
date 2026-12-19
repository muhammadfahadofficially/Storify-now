"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSwatchColor, isColorOptionName } from "@/lib/products/color-swatch";
import { dispatchCartFlyEvent } from "@/components/layout/cart-fly-animator";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { useProductPurchase } from "./product-purchase";
import { QuoteButton } from "./product-purchase-rows";

/**
 * Full-width Header-matching Glass Surface (Storify v3.2.9):
 * - White version (light mode): soft black outer glow
 * - Black version (dark mode): soft white outer glow
 * - Bottom-border transparency: fades cleanly at the bottom edge (`border-b-transparent`)
 */
const DOCK_GLASS_CLASS =
  "border border-t-white/45 border-x-white/30 border-b-transparent shadow-[0_6px_26px_rgba(0,0,0,0.16)] backdrop-blur-xl dark:border-t-white/20 dark:border-x-white/12 dark:border-b-transparent dark:shadow-[0_0_24px_rgba(255,255,255,0.15)]";

const DOCK_GLASS_STYLE = {
  backgroundColor: "rgb(var(--glass-surface-rgb) / 86%)",
};

/**
 * Glassy "Swipe to Buy" control matching the Header's frosted glass look & full width.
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
  const startXRef = useRef(0);
  const maxTravelRef = useRef(1);
  const pointerIdRef = useRef<number | null>(null);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || loading) return;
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

    if (progress >= 0.65) {
      setProgress(0);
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
          void onConfirm();
        }
      }}
      style={DOCK_GLASS_STYLE}
      className={cn(
        "relative flex h-[52px] flex-1 select-none items-center overflow-hidden rounded-full px-1.5 touch-none",
        DOCK_GLASS_CLASS,
        disabled ? "opacity-50" : "cursor-grab active:cursor-grabbing",
      )}
    >
      {!disabled && !loading ? (
        <span
          aria-hidden="true"
          className="storify-slide-shimmer pointer-events-none absolute inset-0"
        />
      ) : null}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 rounded-full bg-foreground/[0.12] dark:bg-white/15"
        style={{
          width: dragging ? `calc(46px + ${progress} * (100% - 46px))` : "0%",
          transition: dragging ? "none" : "width 240ms cubic-bezier(0.22,1,0.36,1)",
        }}
      />

      <div
        className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-1.5 pl-11 pr-3 transition-opacity duration-200"
        style={{ opacity: Math.max(0.18, 1 - progress * 1.15) }}
      >
        <span className="truncate text-[13.5px] font-bold tracking-tight text-foreground">
          {label}
        </span>
        <span className="inline-flex items-center -space-x-1.5 text-foreground/75">
          <ChevronRight className="storify-chevron-pulse-1 h-3.5 w-3.5" />
          <ChevronRight className="storify-chevron-pulse-2 h-3.5 w-3.5" />
          <ChevronRight className="storify-chevron-pulse-3 h-3.5 w-3.5" />
        </span>
      </div>

      <div
        className="relative z-20 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border border-white/50 bg-foreground text-background shadow-[0_4px_14px_rgba(0,0,0,0.22)] dark:border-white/20"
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

type MergeStatus =
  | { phase: "idle" }
  | { phase: "loading"; mode: "cart" | "buy" }
  | { phase: "done"; mode: "cart" | "buy" };

/**
 * Full-Width Edge-to-Edge Glassy Mobile Product Dock (Storify v3.2.9).
 *
 * - Exact same horizontal width as the 3-box floating mobile header (`px-3 w-full`).
 * - White glow in dark mode, black glow in light mode, transparent bottom border.
 * - Top slim full-width Spec Bar (hides on scroll-down): live Price + Discount +
 *   pre-selected Specifications + Quantity in one clean line.
 * - Bottom row: Circular Cart Icon + Glassy "Swipe to Buy" — on tap/swipe, both
 *   boxes smoothly MERGE into ONE unified bar with a 3-icon loading wave, then
 *   confirm with a green tick and `"Added to Cart!"` / `"Checkout Ready!"`.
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
    discountPercentage,
    formatDisplayPrice,
    purchaseShut,
    isAddingToCart,
    handleAddToCart,
    handleBuyNow,
    selectedImage,
  } = useProductPurchase();

  const { visible: specsVisible } = useScrollReveal({
    enabled: true,
    showDelayMs: 0,
    hideDelayMs: 80,
  });

  const [stepIndex, setStepIndex] = useState(0);
  const [stepDir, setStepDir] = useState<1 | -1>(1);
  const [mergeStatus, setMergeStatus] = useState<MergeStatus>({ phase: "idle" });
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

  const triggerMergedAction = async (mode: "cart" | "buy") => {
    if (purchaseShut || mergeStatus.phase !== "idle") return;
    const rect = cartBtnRef.current?.getBoundingClientRect();
    setMergeStatus({ phase: "loading", mode });

    try {
      if (mode === "cart") {
        await handleAddToCart();
      } else {
        await handleBuyNow();
      }
      setMergeStatus({ phase: "done", mode });

      if (mode === "cart" && rect) {
        const activeMedia = product.media[selectedImage];
        const imgUrl =
          activeMedia?.type === "image"
            ? activeMedia.url
            : activeMedia?.thumbnailUrl || product.media[0]?.url;
        dispatchCartFlyEvent({
          startX: rect.left + rect.width / 2,
          startY: rect.top + rect.height / 2,
          imageUrl: imgUrl,
        });
      }

      window.setTimeout(() => {
        setMergeStatus({ phase: "idle" });
      }, 1750);
    } catch {
      setMergeStatus({ phase: "idle" });
    }
  };

  const isMerged = mergeStatus.phase !== "idle";

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-1 xl:hidden">
      <div className="flex w-full flex-col gap-1.5">
        {/* Full-Width Glass Spec + Live Price Bar (matches exact checkout width, hides on scroll-down) */}
        {activeStep && !isMerged ? (
          <motion.div
            initial={false}
            animate={
              specsVisible
                ? { opacity: 1, y: 0, scale: 1 }
                : reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 18, scale: 0.97 }
            }
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            style={DOCK_GLASS_STYLE}
            className={cn(
              "flex h-10 w-full items-center gap-1.5 rounded-full px-2",
              DOCK_GLASS_CLASS,
              specsVisible ? "pointer-events-auto" : "pointer-events-none",
            )}
          >
            {/* Live Price + Discount Pill */}
            {!quoteOnly ? (
              <div className="flex shrink-0 items-center gap-1 border-r border-border/50 pr-2">
                <span className="text-xs font-extrabold tabular-nums text-foreground">
                  {formatDisplayPrice(displayedPrice * quantity)}
                </span>
                {discountPercentage > 0 && detail.visibility.discountChip ? (
                  <span className="rounded-full bg-store-sale/15 px-1.5 py-0.5 text-[10px] font-bold text-store-sale">
                    -{discountPercentage}%
                  </span>
                ) : null}
              </div>
            ) : null}

            {steps.length > 1 ? (
              <button
                type="button"
                onClick={() => goStep(-1)}
                aria-label="Previous specification"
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
                  <span className="shrink-0 text-[11px] font-semibold text-muted-foreground">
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
                    <div className="flex flex-1 items-center justify-end gap-1">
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
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-foreground/65 transition hover:bg-foreground/10 hover:text-foreground active:scale-90"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </motion.div>
        ) : null}

        {/* Bottom Full-Width Row: Cart Circle + Swipe to Buy OR Unified Merged Confirmation Pill */}
        <div className="pointer-events-auto w-full">
          {quoteOnly ? (
            <QuoteButton className="h-[52px] w-full rounded-full text-sm font-bold" />
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {isMerged ? (
                <motion.div
                  key="merged-pill"
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  style={
                    mergeStatus.phase === "done" ? undefined : DOCK_GLASS_STYLE
                  }
                  className={cn(
                    "flex h-[52px] w-full items-center justify-center gap-2.5 rounded-full px-4 font-bold",
                    mergeStatus.phase === "done"
                      ? "border border-emerald-400/50 bg-emerald-500 text-white shadow-[0_8px_28px_rgba(16,185,129,0.45)]"
                      : cn(DOCK_GLASS_CLASS, "text-foreground"),
                  )}
                >
                  {mergeStatus.phase === "loading" ? (
                    <>
                      {/* 3-Icon Animated Loading Sequence */}
                      <span className="inline-flex items-center gap-1.5">
                        <ShoppingCart className="storify-chevron-pulse-1 h-4 w-4" />
                        <Package className="storify-chevron-pulse-2 h-4 w-4" />
                        <Sparkles className="storify-chevron-pulse-3 h-4 w-4" />
                      </span>
                      <span className="text-[13.5px] font-bold tracking-tight">
                        {mergeStatus.mode === "buy"
                          ? "Checkout Processing..."
                          : "Processing..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <motion.span
                        initial={{ scale: 0.3, rotate: -25 }}
                        animate={{ scale: 1.05, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 520, damping: 22 }}
                        className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/25"
                      >
                        <Check className="h-4 w-4 text-white" strokeWidth={3} />
                      </motion.span>
                      <span className="text-[14px] font-extrabold tracking-tight">
                        {mergeStatus.mode === "buy"
                          ? "Checkout Ready!"
                          : "Added to Cart!"}
                      </span>
                    </>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="split-controls"
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.22 }}
                  className="flex w-full items-center gap-2"
                >
                  {detail.style.actions !== "buy" ? (
                    <motion.button
                      ref={cartBtnRef}
                      type="button"
                      whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                      onClick={() => void triggerMergedAction("cart")}
                      disabled={purchaseShut || isAddingToCart}
                      aria-label="Add to cart"
                      style={DOCK_GLASS_STYLE}
                      className={cn(
                        "relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-foreground transition-transform disabled:opacity-45",
                        DOCK_GLASS_CLASS,
                      )}
                    >
                      <ShoppingCart className="h-5 w-5" />
                    </motion.button>
                  ) : null}

                  {detail.style.actions !== "cart" ? (
                    <SwipeToBuyControl
                      label="Swipe to Buy"
                      disabled={purchaseShut}
                      loading={mergeStatus.phase === "loading" && mergeStatus.mode === "buy"}
                      onConfirm={() => triggerMergedAction("buy")}
                    />
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
}
