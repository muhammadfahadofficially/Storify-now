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
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  HelpCircle,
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
import { useCart } from "@/hooks/use-cart";
import { useRouter } from "@/hooks/use-locale-navigation";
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
import { useProductPurchase } from "./product-purchase";
import { QuoteButton } from "./product-purchase-rows";

/**
 * Exact Header Navigation Bar Glassy Surface (Storify v3.3.3):
 * Mirrors `mobileGlassSurfaceClass` + `mobileCapsuleBgStyle` from `store-header.tsx`.
 */
const HEADER_GLASS_CLASS =
  "border border-border/60 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.18)] backdrop-blur-xl dark:shadow-[0_2px_8px_rgba(0,0,0,0.35),0_14px_34px_-12px_rgba(0,0,0,0.65)] transition-[background-color,border-color] duration-700";

const HEADER_GLASS_STYLE: CSSProperties = {
  backgroundColor: "rgb(var(--glass-surface-rgb) / 78%)",
};

/**
 * Glassy "Swipe to Buy" / "Swipe to Pre-Order" control matching the Header Navigation Bar glass.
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
      style={HEADER_GLASS_STYLE}
      className={cn(
        "relative flex h-[52px] min-w-0 flex-1 select-none items-center overflow-hidden rounded-full px-1.5 touch-none",
        HEADER_GLASS_CLASS,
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
 * Boxless Rotating Info Line (10s cycle) with subtle black glow & restored `?` HelpCircle icon:
 * Cycles smoothly between:
 *  1) Admin-calculated "Earn about X points with this item" (Coins icon + `?`)
 *  2) "Secure payment and buyer protection" (ShieldCheck icon + `?` — taps open Buyer Protection sheet)
 * Zero border/box container — sits cleanly with a subtle black glow so text always reads crisply.
 */
function RotatingInfoLine({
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
    <div className="relative flex min-h-[26px] w-full items-center justify-center px-2 py-0.5">
      <AnimatePresence mode="wait" initial={false}>
        {active === "points" ? (
          <motion.div
            key="ticker-points"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="flex min-w-0 items-center justify-center gap-1.5 text-center text-[clamp(11.5px,3.2vw,13px)] font-semibold leading-tight text-foreground drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
          >
            <Coins className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
            <span className="truncate">
              {tr(
                "common.earnPointsItem",
                "Earn about {points} points with this item",
                { points },
              )}
            </span>
            <HelpCircle
              className="h-3.5 w-3.5 shrink-0 text-foreground/65"
              aria-hidden="true"
            />
          </motion.div>
        ) : protection ? (
          <motion.div
            key="ticker-protection"
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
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
                className="flex min-w-0 max-w-full items-center justify-center gap-1.5 text-center text-[clamp(11.5px,3.2vw,13px)] font-semibold leading-tight text-foreground drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition hover:opacity-85 active:scale-[0.98]"
              >
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {protectionHeadline(protection, say)}
                </span>
                <HelpCircle
                  className="h-3.5 w-3.5 shrink-0 text-foreground/75"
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
 * Inline Mobile Glassy Purchase Block + Separate Floating Dock on Scroll (Storify v3.3.3).
 *
 * - Boxless Specification Selection with smooth Horizontal Scrolling (no "More" popup).
 * - Exact Header Navigation Bar Glassy Look on Swipe-to-Buy & Cart buttons.
 * - Cart-aware: when already in cart, shows compact "Add More!" + "Go to Cart" pill.
 * - Boxless 10s rotating Points / Buyer Protection info line with subtle black glow & `?` icon.
 * - Floating bottom dock appears after scrolling past the inline block and hides at/past Reviews.
 */
export function ProductMobileBottomBar() {
  const reducedMotion = Boolean(useReducedMotion());
  const router = useRouter();
  const { items: cartItems } = useCart();
  const {
    product,
    detail,
    quoteOnly,
    preorderPurchase,
    selectedOptions,
    selectOptionValue,
    selectedVariant,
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

  // Check if this product (or selected variant) is already in the user's cart
  const inCartQuantity = useMemo(() => {
    return cartItems.reduce((sum, item) => {
      if (String(item.productId) !== String(product._id)) return sum;
      if (selectedVariant?._id && item.variantId) {
        return String(item.variantId) === String(selectedVariant._id)
          ? sum + (item.quantity || 0)
          : sum;
      }
      return sum + (item.quantity || 0);
    }, 0);
  }, [cartItems, product._id, selectedVariant?._id]);

  const isInCart = inCartQuantity > 0;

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

  // Show separate floating checkout dock ONLY after scrolling past the inline block,
  // and HIDE it automatically once the user reaches or scrolls past Reviews / Footer.
  useEffect(() => {
    let frame = 0;
    const evaluate = () => {
      frame = 0;
      const anchor = inlineAnchorRef.current;
      if (!anchor) return;
      const anchorRect = anchor.getBoundingClientRect();
      const scrolledPastInline = anchorRect.bottom < 0;

      const reviewsEl =
        document.getElementById("reviews") ?? document.querySelector("footer");
      const reachedReviews = reviewsEl
        ? reviewsEl.getBoundingClientRect().top <= window.innerHeight - 40
        : false;

      setShowFloatingDock(scrolledPastInline && !reachedReviews);
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(evaluate);
    };

    evaluate();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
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
            style={mergeStatus.phase === "done" ? undefined : HEADER_GLASS_STYLE}
            className={cn(
              "flex h-[52px] w-full items-center justify-center gap-2.5 rounded-full px-4 font-bold",
              mergeStatus.phase === "done"
                ? "border border-emerald-400/50 bg-emerald-500 text-white shadow-[0_8px_28px_rgba(16,185,129,0.45)]"
                : cn(HEADER_GLASS_CLASS, "text-foreground"),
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
          isInCart ? (
            /* Item already in Cart: Go to Cart + compact Add More! + quick Checkout */
            <motion.div
              key="in-cart-wide"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="flex w-full items-center gap-2"
            >
              <motion.button
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                onClick={() => router.push("/cart")}
                style={HEADER_GLASS_STYLE}
                className={cn(
                  "relative flex h-[52px] min-w-0 flex-1 items-center justify-center gap-1.5 overflow-hidden rounded-full px-3.5 text-[13.5px] font-bold tracking-tight text-foreground transition",
                  HEADER_GLASS_CLASS,
                )}
              >
                <ShoppingCart className="h-4 w-4 shrink-0" />
                <span className="truncate">Go to Cart</span>
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-[11px] font-bold text-background tabular-nums">
                  {inCartQuantity}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-75" />
              </motion.button>

              <motion.button
                ref={attachCartRef ? cartBtnRef : undefined}
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                onClick={() => void triggerMergedAction("cart")}
                disabled={purchaseShut || isAddingToCart}
                style={HEADER_GLASS_STYLE}
                className={cn(
                  "relative flex h-[52px] shrink-0 items-center justify-center gap-1 rounded-full px-3.5 text-xs font-bold tracking-tight text-foreground transition disabled:opacity-45",
                  HEADER_GLASS_CLASS,
                )}
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span>Add More!</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                onClick={() => void triggerMergedAction("buy")}
                disabled={purchaseShut}
                aria-label={swipeLabel}
                style={HEADER_GLASS_STYLE}
                className={cn(
                  "relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-foreground transition disabled:opacity-45",
                  HEADER_GLASS_CLASS,
                )}
              >
                <Zap className="h-5 w-5" />
              </motion.button>
            </motion.div>
          ) : (
            /* Not in Cart yet: Expanded Full-Width Header-Glassy "Add to Cart" + Compact Checkout Circle */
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
                style={HEADER_GLASS_STYLE}
                className={cn(
                  "relative flex h-[52px] min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-4 text-[13.5px] font-bold tracking-tight text-foreground transition disabled:opacity-45",
                  HEADER_GLASS_CLASS,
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
                style={HEADER_GLASS_STYLE}
                className={cn(
                  "relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-foreground transition disabled:opacity-45",
                  HEADER_GLASS_CLASS,
                )}
              >
                <Zap className="h-5 w-5" />
              </motion.button>
            </motion.div>
          )
        ) : (
          /* Alternating Phase A: Compact Cart Circle (shows live count if in cart) + Full-Width Header-Glassy "Swipe to Buy / Pre-Order" */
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
                onClick={() => {
                  if (isInCart) {
                    setSpotlight("cart");
                  } else {
                    void triggerMergedAction("cart");
                  }
                }}
                disabled={purchaseShut || isAddingToCart}
                aria-label={isInCart ? "Go to cart or add more" : "Add to cart"}
                style={HEADER_GLASS_STYLE}
                className={cn(
                  "relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full text-foreground transition-transform disabled:opacity-45",
                  HEADER_GLASS_CLASS,
                )}
              >
                <ShoppingCart className="h-5 w-5" />
                {isInCart ? (
                  <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background shadow-sm tabular-nums">
                    {inCartQuantity}
                  </span>
                ) : null}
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
      {/* 1. INLINE (Unpinned) Mobile Purchase Block */}
      <div
        ref={inlineAnchorRef}
        className="flex w-full flex-col gap-2 xl:hidden"
      >
        {/* Boxless Color / Size / Attributes Horizontal Scroll Selector (no outer box, no More popup) */}
        {activeStep && !isMerged ? (
          <div className="flex min-h-[38px] w-full items-center gap-1 py-0.5">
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
                  className="flex w-full min-w-0 items-center"
                >
                  {activeStep.kind === "option" ? (
                    <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-1.5 overflow-x-auto px-0.5 py-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                            <span className="whitespace-nowrap">
                              {val.value}
                            </span>
                          </button>
                        );
                      })}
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

        {/* Inline 15s Alternating Cart + Checkout Row (Header Glass Look) */}
        <div className="w-full">{renderActionRow(true)}</div>

        {/* Boxless 10s Rotating Info Line with subtle black glow & `?` icon */}
        {!quoteOnly ? (
          <RotatingInfoLine
            amount={displayedPrice * quantity}
            preorderPurchase={preorderPurchase}
          />
        ) : null}
      </div>

      {/* 2. SEPARATE FLOATING BOTTOM DOCK (appears ONLY after scrolling past inline block, hides at/past Reviews) */}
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
                <RotatingInfoLine
                  amount={displayedPrice * quantity}
                  preorderPurchase={preorderPurchase}
                />
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
