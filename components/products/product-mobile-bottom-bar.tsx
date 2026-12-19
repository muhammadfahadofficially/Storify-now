"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Loader2,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Zap,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { getSwatchColor, isColorOptionName } from "@/lib/products/color-swatch";
import { dispatchCartFlyEvent } from "@/components/layout/cart-fly-animator";
import {
  ProtectionDetails,
  usePaymentProtection,
} from "@/components/checkout/payment-protection";
import { protectionHeadline } from "@/lib/checkout/payment-protection";
import { useFallbackTranslator } from "@/hooks/use-fallback-translator";
import { useLoyaltyEarnRule } from "@/hooks/use-loyalty-earn-rule";
import { estimateEarnedPoints } from "@/lib/loyalty/earn-estimate";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useProductPurchase } from "./product-purchase";
import { QuoteButton } from "./product-purchase-rows";

/**
 * Header-matching Glass Surface (Storify v3.3.2):
 * - White version (light mode): soft black outer glow
 * - Black version (dark mode): soft white outer glow
 * - Bottom-border transparency (`border-b-transparent`)
 */
const DOCK_GLASS_CLASS =
  "border border-t-white/45 border-x-white/30 border-b-transparent shadow-[0_6px_24px_rgba(0,0,0,0.14)] backdrop-blur-xl dark:border-t-white/20 dark:border-x-white/12 dark:border-b-transparent dark:shadow-[0_0_22px_rgba(255,255,255,0.14)]";

const DOCK_GLASS_STYLE: CSSProperties = {
  backgroundColor: "rgb(var(--glass-surface-rgb) / 86%)",
};

/**
 * Glassy "Swipe to Buy" / "Swipe to Pre-Order" control adopting Admin semantic colors.
 */
function SwipeToBuyControl({
  label,
  disabled,
  loading,
  isPreorder,
  accentBg,
  accentColor,
  onConfirm,
}: {
  label: string;
  disabled: boolean;
  loading: boolean;
  isPreorder: boolean;
  accentBg?: string;
  accentColor?: string;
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

  const thumbStyle: CSSProperties = {
    position: "absolute",
    left: 5,
    transform: `translateX(${travelPx})`,
    transition: dragging
      ? "none"
      : "transform 280ms cubic-bezier(0.22,1,0.36,1)",
    ...(isPreorder
      ? {
          backgroundColor: accentBg || "#2563eb",
          color: accentColor || "#ffffff",
        }
      : accentBg
        ? {
            backgroundColor: accentBg,
            color: accentColor || "#ffffff",
          }
        : {}),
  };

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
        "relative flex h-[52px] min-w-0 flex-1 select-none items-center overflow-hidden rounded-full px-1.5 touch-none",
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
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 rounded-full",
          isPreorder
            ? "bg-blue-500/20"
            : "bg-foreground/[0.12] dark:bg-white/15",
        )}
        style={{
          width: dragging ? `calc(46px + ${progress} * (100% - 46px))` : "0%",
          transition: dragging ? "none" : "width 240ms cubic-bezier(0.22,1,0.36,1)",
        }}
      />

      <div
        className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-1.5 pl-11 pr-3 transition-opacity duration-200"
        style={{ opacity: Math.max(0.18, 1 - progress * 1.15) }}
      >
        <span
          className={cn(
            "truncate text-[13.5px] font-bold tracking-tight",
            isPreorder ? "text-blue-600 dark:text-blue-400" : "text-foreground",
          )}
        >
          {label}
        </span>
        <span
          className={cn(
            "inline-flex items-center -space-x-1.5",
            isPreorder ? "text-blue-600/80 dark:text-blue-400/80" : "text-foreground/75",
          )}
        >
          <ChevronRight className="storify-chevron-pulse-1 h-3.5 w-3.5" />
          <ChevronRight className="storify-chevron-pulse-2 h-3.5 w-3.5" />
          <ChevronRight className="storify-chevron-pulse-3 h-3.5 w-3.5" />
        </span>
      </div>

      <div
        className={cn(
          "relative z-20 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border border-white/50 shadow-[0_4px_14px_rgba(0,0,0,0.22)] dark:border-white/20",
          !isPreorder && !accentBg && "bg-foreground text-background",
        )}
        style={thumbStyle}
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

/**
 * Header-Style Glassy Rotating Info Pill (10s cycle):
 * Cycles smoothly between:
 *  1) Admin-calculated "Earn about X points with this item" (Coins icon)
 *  2) "Secure payment and buyer protection" (ShieldCheck icon — taps open Buyer Protection sheet)
 * Auto-fits cleanly on every mobile font size without clashing with background text.
 */
function RotatingInfoPill({
  amount,
  preorderPurchase,
}: {
  amount: number;
  preorderPurchase: boolean;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const t = useTranslations();
  const tr = useFallbackTranslator(t);
  const rule = useLoyaltyEarnRule();
  const points = estimateEarnedPoints(rule, amount, 0);
  const { facts: protection, say } = usePaymentProtection();
  const { fulfillment, finalSale, selectedVariant } = useProductPurchase();

  const returns = fulfillment?.returns ?? null;
  const isFinalSaleChoice = Boolean(
    finalSale?.product ||
      (selectedVariant && finalSale?.variants?.[selectedVariant._id]),
  );

  const hasPoints = points > 0;
  const hasProtection = Boolean(protection?.places.product);

  const slides = useMemo(() => {
    const items: Array<"points" | "protection"> = [];
    if (hasPoints) items.push("points");
    if (hasProtection) items.push("protection");
    return items;
  }, [hasPoints, hasProtection]);

  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 10000);
    return () => window.clearInterval(id);
  }, [slides.length]);

  if (slides.length === 0) return null;

  const active = slides[slideIdx % slides.length];

  return (
    <div
      style={DOCK_GLASS_STYLE}
      className={cn(
        "relative flex min-h-[38px] w-full items-center justify-center overflow-hidden rounded-full px-3.5 py-1.5",
        DOCK_GLASS_CLASS,
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        {active === "points" ? (
          <motion.div
            key="ticker-points"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-w-0 items-center justify-center gap-1.5 text-center text-[clamp(11px,3.1vw,12.5px)] font-semibold leading-tight text-foreground"
          >
            <Coins className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
            <span className="truncate">
              {tr(
                "common.earnPointsItem",
                "Earn about {points} points with this item",
                { points },
              )}
            </span>
          </motion.div>
        ) : protection ? (
          <motion.div
            key="ticker-protection"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full min-w-0 items-center justify-center"
          >
            <ProtectionDetails
              facts={protection}
              scope={{
                kind: "product",
                returns: returns ? { windowDays: returns.windowDays } : null,
                finalSale: isFinalSaleChoice,
                preorder: preorderPurchase,
              }}
            >
              <button
                type="button"
                className="flex min-w-0 max-w-full items-center justify-center gap-1.5 text-center text-[clamp(11px,3.1vw,12.5px)] font-semibold leading-tight text-foreground"
              >
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {protectionHeadline(protection, say)}
                </span>
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0 opacity-60"
                  aria-hidden="true"
                />
              </button>
            </ProtectionDetails>
          </motion.div>
        ) : null}
      </AnimatePresence>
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
 * Inline Mobile Glassy Purchase Block + Separate Floating Dock on Scroll (Storify v3.3.2).
 *
 * 1. INLINE (unpinned, locked right below Price on the Product Page):
 *    - Clean Glassy Spec/Color/Attributes Bar (no price/% off, no "Select color" clutter;
 *      shows a "More ▾" dropdown button when > 3 options exist, opening a glassy bottom sheet).
 *    - 15-second alternating expanded Cart / Swipe-to-Buy (or Swipe-to-Pre-Order) row with
 *      Unified Merge-Box morph animation (3-icon wave -> green checkmark confirmation).
 *    - 10-second rotating Header-style Glassy Info Pill (Earn points <-> Secure payment & buyer protection).
 * 2. SEPARATE FLOATING DOCK (appears ONLY once the user scrolls past the inline checkout block):
 *    - Clean bottom glassy Checkout row (same 15s alternating animation) + 10s rotating Info Pill.
 */
export function ProductMobileBottomBar() {
  const reducedMotion = Boolean(useReducedMotion());
  const {
    product,
    detail,
    quoteOnly,
    preorderPurchase,
    selectedOptions,
    selectOptionValue,
    quantity,
    setQuantity,
    quantityMin,
    quantityStep,
    quantityMax,
    displayedPrice,
    purchaseShut,
    isAddingToCart,
    handleAddToCart,
    handleBuyNow,
    selectedImage,
  } = useProductPurchase();

  const inlineAnchorRef = useRef<HTMLDivElement | null>(null);
  const cartBtnRef = useRef<HTMLButtonElement | null>(null);
  const [showFloatingDock, setShowFloatingDock] = useState(false);

  const [stepIndex, setStepIndex] = useState(0);
  const [stepDir, setStepDir] = useState<1 | -1>(1);
  const [mergeStatus, setMergeStatus] = useState<MergeStatus>({ phase: "idle" });

  // 15-second alternating Cart-wide <-> Checkout-wide spotlight animation
  const [spotlight, setSpotlight] = useState<"buy" | "cart">("buy");

  // Bottom sheet for long Color / Attribute lists ("More ▾")
  const [moreOptionIndex, setMoreOptionIndex] = useState<number | null>(null);

  const sty = detail.style;
  const canShowBoth =
    !quoteOnly &&
    !preorderPurchase &&
    sty.actions !== "buy" &&
    sty.actions !== "cart";

  useEffect(() => {
    if (!canShowBoth || reducedMotion) {
      setSpotlight("buy");
      return;
    }
    const id = window.setInterval(() => {
      setSpotlight((prev) => (prev === "buy" ? "cart" : "buy"));
    }, 15000);
    return () => window.clearInterval(id);
  }, [canShowBoth, reducedMotion]);

  // Show separate floating checkout dock ONLY after scrolling past the inline block
  useEffect(() => {
    const el = inlineAnchorRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const scrolledPastTop =
          !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setShowFloatingDock(scrolledPastTop);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
  const swipeLabel = preorderPurchase ? "Swipe to Pre-Order" : "Swipe to Buy";
  const doneLabel =
    mergeStatus.phase === "done"
      ? mergeStatus.mode === "buy"
        ? preorderPurchase
          ? "Pre-Order Ready!"
          : "Checkout Ready!"
        : preorderPurchase
          ? "Added Pre-Order!"
          : "Added to Cart!"
      : "";

  const moreStep =
    moreOptionIndex !== null
      ? steps.find(
          (s): s is Extract<SpecStep, { kind: "option" }> =>
            s.kind === "option" && s.index === moreOptionIndex,
        )
      : null;

  /** Shared 15-second alternating Cart + Checkout / Merge-Box action bar */
  const renderActionRow = (attachCartRef: boolean) => {
    if (quoteOnly) {
      return (
        <QuoteButton className="h-[52px] w-full rounded-full text-sm font-bold" />
      );
    }

    return (
      <AnimatePresence mode="wait" initial={false}>
        {isMerged ? (
          <motion.div
            key="merged-pill"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            style={mergeStatus.phase === "done" ? undefined : DOCK_GLASS_STYLE}
            className={cn(
              "flex h-[52px] w-full items-center justify-center gap-2.5 rounded-full px-4 font-bold",
              mergeStatus.phase === "done"
                ? "border border-emerald-400/50 bg-emerald-500 text-white shadow-[0_8px_28px_rgba(16,185,129,0.45)]"
                : cn(DOCK_GLASS_CLASS, "text-foreground"),
            )}
          >
            {mergeStatus.phase === "loading" ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <ShoppingCart className="storify-chevron-pulse-1 h-4 w-4" />
                  <Package className="storify-chevron-pulse-2 h-4 w-4" />
                  <Sparkles className="storify-chevron-pulse-3 h-4 w-4" />
                </span>
                <span className="text-[13.5px] font-bold tracking-tight">
                  {mergeStatus.mode === "buy"
                    ? preorderPurchase
                      ? "Pre-Order Processing..."
                      : "Checkout Processing..."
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
                  {doneLabel}
                </span>
              </>
            )}
          </motion.div>
        ) : spotlight === "cart" && canShowBoth ? (
          /* Alternating Phase B: Expanded Full-Width Glassy "Add to Cart" + Compact Checkout Circle */
          <motion.div
            key="cart-wide"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full items-center gap-2"
          >
            <motion.button
              ref={attachCartRef ? cartBtnRef : undefined}
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.97 }}
              onClick={() => void triggerMergedAction("cart")}
              disabled={purchaseShut || isAddingToCart}
              style={DOCK_GLASS_STYLE}
              className={cn(
                "relative flex h-[52px] min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-4 text-[13.5px] font-bold tracking-tight text-foreground transition disabled:opacity-45",
                DOCK_GLASS_CLASS,
              )}
            >
              <span
                aria-hidden="true"
                className="storify-slide-shimmer pointer-events-none absolute inset-0"
              />
              <ShoppingCart className="relative z-10 h-4 w-4 shrink-0" />
              <span className="relative z-10 truncate">Add to Cart</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.88 }}
              onClick={() => void triggerMergedAction("buy")}
              disabled={purchaseShut}
              aria-label={swipeLabel}
              style={DOCK_GLASS_STYLE}
              className={cn(
                "relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-foreground transition disabled:opacity-45",
                DOCK_GLASS_CLASS,
              )}
            >
              <Zap className="h-5 w-5" />
            </motion.button>
          </motion.div>
        ) : (
          /* Alternating Phase A: Compact Cart Circle + Expanded Full-Width "Swipe to Buy / Pre-Order" */
          <motion.div
            key="buy-wide"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full items-center gap-2"
          >
            {sty.actions !== "buy" && !preorderPurchase ? (
              <motion.button
                ref={attachCartRef ? cartBtnRef : undefined}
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

            {sty.actions !== "cart" || preorderPurchase ? (
              <SwipeToBuyControl
                label={swipeLabel}
                disabled={purchaseShut}
                loading={
                  mergeStatus.phase === "loading" && mergeStatus.mode === "buy"
                }
                isPreorder={preorderPurchase}
                accentBg={
                  preorderPurchase
                    ? sty.preorderBackground || "#2563eb"
                    : sty.buyBackground || undefined
                }
                accentColor={
                  preorderPurchase ? sty.preorderColor || "#ffffff" : undefined
                }
                onConfirm={() => triggerMergedAction("buy")}
              />
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>
    );
  };

  return (
    <>
      {/* 1. INLINE (Unpinned) Mobile Glassy Purchase Block */}
      <div
        ref={inlineAnchorRef}
        className="flex w-full flex-col gap-2.5 xl:hidden"
      >
        {/* Clean Glassy Color / Size / Attributes Selector (no price, no "Select color" label) */}
        {activeStep && !isMerged ? (
          <div
            style={DOCK_GLASS_STYLE}
            className={cn(
              "flex min-h-[48px] w-full items-center gap-1.5 rounded-full px-2 py-1.5",
              DOCK_GLASS_CLASS,
            )}
          >
            {steps.length > 1 ? (
              <button
                type="button"
                onClick={() => goStep(-1)}
                aria-label="Previous option"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-foreground/75 transition hover:bg-foreground/10 hover:text-foreground active:scale-90"
              >
                <ChevronLeft className="h-4 w-4" />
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
                  className="flex w-full min-w-0 items-center justify-center gap-1.5"
                >
                  {activeStep.kind === "option" ? (
                    <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5 overflow-x-auto py-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {activeStep.values.slice(0, 3).map((val) => {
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
                                window.setTimeout(() => goStep(1), 240);
                              }
                            }}
                            className={cn(
                              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-all active:scale-95",
                              selected
                                ? "bg-foreground text-background shadow-xs"
                                : "bg-foreground/[0.08] text-foreground hover:bg-foreground/15",
                            )}
                          >
                            {swatch ? (
                              <span
                                className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20 shadow-2xs"
                                style={{ backgroundColor: swatch }}
                              />
                            ) : null}
                            <span className="max-w-[84px] truncate">
                              {val.value}
                            </span>
                          </button>
                        );
                      })}

                      {activeStep.values.length > 3 ? (
                        <button
                          type="button"
                          onClick={() => setMoreOptionIndex(activeStep.index)}
                          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 text-xs font-bold text-foreground transition hover:bg-foreground/12 active:scale-95"
                        >
                          <span>More</span>
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex flex-1 items-center justify-center gap-2">
                      <span className="text-xs font-semibold text-muted-foreground">
                        Qty
                      </span>
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-foreground/[0.08] p-1">
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity(
                              Math.max(quantityMin, quantity - quantityStep),
                            )
                          }
                          disabled={quantity <= quantityMin}
                          aria-label="Decrease quantity"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/95 text-foreground transition active:scale-90 disabled:opacity-35"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-6 text-center text-xs font-bold tabular-nums text-foreground">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity(
                              Math.min(quantityMax, quantity + quantityStep),
                            )
                          }
                          disabled={quantity + quantityStep > quantityMax}
                          aria-label="Increase quantity"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/95 text-foreground transition active:scale-90 disabled:opacity-35"
                        >
                          <Plus className="h-3.5 w-3.5" />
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
                aria-label="Next option"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-foreground/75 transition hover:bg-foreground/10 hover:text-foreground active:scale-90"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Inline 15s Alternating Cart + Checkout Row */}
        <div className="w-full">{renderActionRow(true)}</div>

        {/* Inline 10s Rotating Glassy Info Pill (Earn Points <-> Buyer Protection) */}
        {!quoteOnly ? (
          <RotatingInfoPill
            amount={displayedPrice * quantity}
            preorderPurchase={preorderPurchase}
          />
        ) : null}
      </div>

      {/* 2. SEPARATE FLOATING BOTTOM DOCK (appears ONLY once user scrolls past the inline block) */}
      <AnimatePresence>
        {showFloatingDock ? (
          <motion.div
            key="floating-checkout-dock"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 40 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-1 xl:hidden"
          >
            <div className="pointer-events-auto flex w-full flex-col gap-1.5">
              {renderActionRow(false)}
              {!quoteOnly ? (
                <RotatingInfoPill
                  amount={displayedPrice * quantity}
                  preorderPurchase={preorderPurchase}
                />
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* 3. Glassy "More ▾" Bottom Sheet for Long Color / Variable Lists */}
      <Sheet
        open={moreOptionIndex !== null}
        onOpenChange={(open) => {
          if (!open) setMoreOptionIndex(null);
        }}
      >
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="rounded-t-[28px] border-t border-white/30 bg-background/88 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-2 shadow-2xl backdrop-blur-2xl dark:border-white/15 dark:bg-background/85"
        >
          {moreStep ? (
            <>
              <SheetHeader className="p-0 pb-3 text-left">
                <SheetTitle className="text-base font-bold tracking-tight text-foreground">
                  {moreStep.name}
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-wrap gap-2 py-1">
                {moreStep.values.map((val) => {
                  const selected =
                    selectedOptions[moreStep.index] === val.value;
                  const isColor = isColorOptionName(moreStep.name);
                  const swatch = isColor
                    ? getSwatchColor(val.value, val.colorCode)
                    : null;
                  return (
                    <button
                      key={val.value}
                      type="button"
                      onClick={() => {
                        selectOptionValue(moreStep.index, val.value);
                        setMoreOptionIndex(null);
                      }}
                      className={cn(
                        "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-semibold transition active:scale-95",
                        selected
                          ? "border-foreground bg-foreground text-background shadow-sm"
                          : "border-border/70 bg-foreground/[0.06] text-foreground hover:bg-foreground/12",
                      )}
                    >
                      {swatch ? (
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: swatch }}
                        />
                      ) : null}
                      <span>{val.value}</span>
                      {selected ? <Check className="h-3.5 w-3.5" /> : null}
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}
