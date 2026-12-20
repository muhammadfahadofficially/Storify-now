"use client";

import {
  useCallback,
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
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  ShoppingCart,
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useProductPurchase } from "./product-purchase";
import { QuoteButton } from "./product-purchase-rows";

/**
 * Clean unclipped Header Glassy Surface (smooth subtle border + natural shadow, no harsh cut-off).
 */
const HEADER_GLASS_CLASS =
  "border border-border/55 shadow-[0_2px_10px_rgba(0,0,0,0.08)] backdrop-blur-xl dark:border-white/15 dark:shadow-[0_4px_16px_rgba(0,0,0,0.45)] transition-[background-color,border-color,box-shadow] duration-500";

const HEADER_GLASS_STYLE: CSSProperties = {
  backgroundColor: "rgb(var(--glass-surface-rgb) / 80%)",
};

type ActionPhase = "idle" | "loading" | "done";

/**
 * Real physical "Swipe to Buy Now" / "Swipe to Pre-Order" control:
 * - Lightning bolt (`Zap`) icon inside the movable thumb circle.
 * - Moves ONLY the thumb circle smoothly with the user's finger (no moving glow trail behind it).
 * - Stops pointer/click propagation so half-swipes never press underlying page buttons.
 * - Reports active interaction so auto-cycling pauses while touching/swiping.
 * - On swipe completion: animates a lightning Zap burst + smoothly transitions label to "Opening checkout".
 */
function SwipeToBuyControl({
  label,
  disabled,
  status,
  isPreorder,
  accentBg,
  accentColor,
  onInteractionChange,
  onConfirm,
}: {
  label: string;
  disabled: boolean;
  status: ActionPhase;
  isPreorder: boolean;
  accentBg?: string;
  accentColor?: string;
  onInteractionChange?: (active: boolean) => void;
  onConfirm: () => void | Promise<void>;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const maxTravelRef = useRef(1);
  const pointerIdRef = useRef<number | null>(null);

  const busy = status !== "idle";

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (disabled || busy) return;
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const thumbSize = 42;
    maxTravelRef.current = Math.max(1, rect.width - thumbSize - 10);
    startXRef.current = e.clientX;
    pointerIdRef.current = e.pointerId;
    try {
      track.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture errors
    }
    setDragging(true);
    onInteractionChange?.(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const dx = Math.max(0, e.clientX - startXRef.current);
    setProgress(Math.min(1, dx / maxTravelRef.current));
  };

  const finishDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const track = trackRef.current;
    try {
      if (track?.hasPointerCapture(e.pointerId)) {
        track.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    pointerIdRef.current = null;
    setDragging(false);

    if (progress >= 0.72) {
      setProgress(0);
      void onConfirm();
    } else {
      setProgress(0);
      onInteractionChange?.(false);
    }
  };

  const travelPx = Math.round(progress * maxTravelRef.current);

  const thumbStyle: CSSProperties = {
    position: "absolute",
    left: 5,
    transform: `translate3d(${travelPx}px, 0, 0)`,
    transition: dragging
      ? "none"
      : "transform 260ms cubic-bezier(0.22,1,0.36,1)",
    ...(isPreorder
      ? {
          backgroundColor: accentBg || "#2563eb",
        }
      : accentBg
        ? {
            backgroundColor: accentBg,
          }
        : {}),
  };

  if (status !== "idle") {
    return (
      <motion.div
        key="swipe-active-state"
        initial={reducedMotion ? { opacity: 0 } : { opacity: 0.85, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        style={status === "done" ? undefined : HEADER_GLASS_STYLE}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative flex h-[52px] min-w-0 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-4 text-[13.5px] font-bold tracking-tight transition-all",
          status === "done"
            ? "border border-emerald-400/50 bg-emerald-500 text-white shadow-[0_6px_22px_rgba(16,185,129,0.35)]"
            : cn(
                HEADER_GLASS_CLASS,
                "ring-1 ring-primary/45 text-foreground",
              ),
        )}
      >
        {/* Subtle lightning pulse sweep when opening checkout */}
        {status === "loading" && !reducedMotion ? (
          <motion.span
            aria-hidden="true"
            initial={{ x: "-100%", opacity: 0.5 }}
            animate={{ x: "200%", opacity: [0.2, 0.55, 0.2] }}
            transition={{ duration: 1.15, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-primary/25 to-transparent"
          />
        ) : null}

        <AnimatePresence mode="wait" initial={false}>
          {status === "loading" ? (
            <motion.span
              key="opening-checkout"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 inline-flex items-center gap-2"
            >
              <motion.span
                animate={
                  reducedMotion
                    ? undefined
                    : { scale: [1, 1.24, 0.96, 1.15, 1], rotate: [0, -10, 8, -4, 0] }
                }
                transition={{ duration: 0.75, repeat: Infinity, ease: "easeInOut" }}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"
              >
                <Zap className="h-3.5 w-3.5 fill-current" />
              </motion.span>
              <span className="truncate">
                {isPreorder ? "Opening pre-order..." : "Opening checkout"}
              </span>
            </motion.span>
          ) : (
            <motion.span
              key="checkout-ready"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 inline-flex items-center gap-2"
            >
              <Check className="h-4 w-4 shrink-0 text-white" strokeWidth={3} />
              <span className="truncate">
                {isPreorder ? "Pre-Order Ready!" : "Opening checkout"}
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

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
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
      }}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !disabled && !busy) {
          e.preventDefault();
          void onConfirm();
        }
      }}
      style={HEADER_GLASS_STYLE}
      className={cn(
        "relative flex h-[52px] min-w-0 flex-1 select-none items-center rounded-full px-1.5 touch-none",
        HEADER_GLASS_CLASS,
        disabled ? "opacity-50" : "cursor-grab active:cursor-grabbing",
      )}
    >
      {/* Centered label (no moving glow trail behind the thumb) */}
      <div
        className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-1.5 pl-11 pr-3 transition-opacity duration-200"
        style={{ opacity: Math.max(0.15, 1 - progress * 1.25) }}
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
            isPreorder ? "text-blue-600/80 dark:text-blue-400/80" : "text-primary",
          )}
        >
          <ChevronRight className="storify-chevron-pulse-1 h-3.5 w-3.5" />
          <ChevronRight className="storify-chevron-pulse-2 h-3.5 w-3.5" />
          <ChevronRight className="storify-chevron-pulse-3 h-3.5 w-3.5" />
        </span>
      </div>

      {/* Physical swipe thumb circle with Lightning (Zap) icon: white in light mode, dark in dark mode */}
      <div
        className={cn(
          "pointer-events-none relative z-20 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full shadow-[0_3px_10px_rgba(0,0,0,0.22)]",
          !isPreorder && !accentBg && "bg-primary",
        )}
        style={thumbStyle}
      >
        <Zap
          className="h-[18px] w-[18px] fill-current text-white dark:text-neutral-950"
          strokeWidth={2.2}
        />
      </div>
    </div>
  );
}

/**
 * Boxless Rotating Info Line (10s cycle):
 * - Pauses rotation whenever EITHER the Points popup or Buyer Protection popup is open.
 * - Keeps ProtectionDetails mounted outside the AnimatePresence swap so it NEVER auto-closes!
 * - Points popup uses ONLY the real website Sheet grab handle (no duplicate middle bar).
 * - Adds a subtle, natural dark border glow when floating on scroll.
 */
function RotatingInfoLine({
  amount,
  preorderPurchase,
  floating = false,
}: {
  amount: number;
  preorderPurchase: boolean;
  floating?: boolean;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const t = useTranslations();
  const tr = useFallbackTranslator(t);
  const rule = useLoyaltyEarnRule();
  const points = estimateEarnedPoints(rule, amount, 0);
  const router = useRouter();
  const { facts: protection, say } = usePaymentProtection();
  const { product, locale, fulfillment, finalSale, selectedVariant } = useProductPurchase();
  const [pointsSheetOpen, setPointsSheetOpen] = useState(false);
  const [protectionSheetOpen, setProtectionSheetOpen] = useState(false);
  const [chatSheetOpen, setChatSheetOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState("");

  const returns = fulfillment?.returns ?? null;
  const isFinalSaleChoice = Boolean(
    finalSale?.product ||
      (selectedVariant && finalSale?.variants?.[selectedVariant._id]),
  );

  const hasPoints = points > 0;
  const hasProtection = Boolean(protection?.places.product);

  const slides = useMemo(() => {
    const items: Array<"points" | "protection" | "chat"> = [];
    if (hasPoints) items.push("points");
    if (hasProtection) items.push("protection");
    items.push("chat");
    return items;
  }, [hasPoints, hasProtection]);

  const [slideIdx, setSlideIdx] = useState(0);

  // Pause rotation while any popup sheet is open so nothing shifts or closes unexpectedly
  useEffect(() => {
    if (slides.length <= 1 || pointsSheetOpen || protectionSheetOpen || chatSheetOpen) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 9000);
    return () => window.clearInterval(id);
  }, [slides.length, pointsSheetOpen, protectionSheetOpen, chatSheetOpen]);

  const openSellerChat = (prefill?: string) => {
    const params = new URLSearchParams();
    if (product?._id) params.set("product", String(product._id));
    const vendorRef = (product as { vendor?: unknown })?.vendor;
    const vendorId =
      typeof vendorRef === "string"
        ? vendorRef
        : vendorRef && typeof vendorRef === "object" && "_id" in vendorRef
          ? String((vendorRef as { _id?: string })._id || "")
          : "";
    if (vendorId) params.set("vendor", vendorId);
    if (selectedVariant?._id) params.set("variant", String(selectedVariant._id));
    if (selectedVariant?.name) params.set("variantName", selectedVariant.name);
    const msg = (prefill ?? chatDraft).trim();
    if (msg) params.set("draft", msg);
    const query = params.toString();
    setChatSheetOpen(false);
    router.push(`/${locale}/account/inbox${query ? `?${query}` : ""}`);
  };

  if (slides.length === 0) return null;

  const active = slides[slideIdx % slides.length];

  const pillClass = floating
    ? "inline-flex min-w-0 max-w-full items-center justify-center gap-1.5 bg-transparent px-1 py-0.5 text-center text-[clamp(11.5px,3.1vw,12.5px)] font-semibold leading-tight text-foreground [text-shadow:0_0_8px_rgba(0,0,0,0.85),0_1px_2px_rgba(0,0,0,0.95)] dark:[text-shadow:0_0_10px_rgba(0,0,0,0.95),0_1px_3px_rgba(0,0,0,1)] transition hover:opacity-90 active:scale-[0.98]"
    : "flex min-w-0 max-w-full items-center justify-center gap-1.5 text-center text-[clamp(11.5px,3.2vw,13px)] font-semibold leading-tight text-foreground drop-shadow-[0_1px_6px_rgba(0,0,0,0.22)] transition hover:opacity-85 active:scale-[0.98]";

  return (
    <>
      <div className="relative flex min-h-[24px] w-full items-center justify-center px-2">
        <AnimatePresence mode="wait" initial={false}>
          {active === "points" ? (
            <motion.div
              key="ticker-points"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex w-full min-w-0 items-center justify-center"
            >
              <button
                type="button"
                onClick={() => setPointsSheetOpen(true)}
                className={pillClass}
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
                  className="h-3.5 w-3.5 shrink-0 text-foreground/75"
                  aria-hidden="true"
                />
              </button>
            </motion.div>
          ) : active === "protection" && protection ? (
            <motion.div
              key="ticker-protection"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex w-full min-w-0 items-center justify-center"
            >
              <button
                type="button"
                onClick={() => setProtectionSheetOpen(true)}
                className={pillClass}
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
            </motion.div>
          ) : (
            <motion.div
              key="ticker-chat"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex w-full min-w-0 items-center justify-center"
            >
              <button
                type="button"
                onClick={() => setChatSheetOpen(true)}
                className={pillClass}
              >
                <MessageCircle
                  className="h-3.5 w-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">
                  {tr("chat.askAboutProduct", "Ask about this product?")}
                </span>
                <HelpCircle
                  className="h-3.5 w-3.5 shrink-0 text-foreground/75"
                  aria-hidden="true"
                />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Buyer Protection Sheet mounted outside AnimatePresence so ticker changes NEVER auto-close it */}
      {protection ? (
        <ProtectionDetails
          facts={protection}
          scope={{
            kind: "product",
            returns: returns ? { windowDays: returns.windowDays } : null,
            finalSale: isFinalSaleChoice,
            preorder: preorderPurchase,
          }}
          open={protectionSheetOpen}
          onOpenChange={setProtectionSheetOpen}
        >
          <span className="sr-only" aria-hidden="true" />
        </ProtectionDetails>
      ) : null}

      {/* Loyalty Points Info Popup Sheet — uses ONLY the native Sheet grab bar */}
      <Sheet open={pointsSheetOpen} onOpenChange={setPointsSheetOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="rounded-t-[28px] border-t border-border/60 bg-background/95 px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-2 shadow-2xl backdrop-blur-2xl dark:border-white/15 dark:bg-zinc-950/95"
        >
          <SheetHeader className="p-0 pb-2 text-left">
            <SheetTitle className="flex items-center gap-2 text-base font-bold tracking-tight text-foreground">
              <Coins className="h-5 w-5 text-amber-500" />
              <span>Rewards &amp; Loyalty Points</span>
            </SheetTitle>
          </SheetHeader>
          <div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">
              {tr(
                "common.earnPointsItem",
                "Earn about {points} points with this item",
                { points },
              )}
            </p>
            <p>
              Points are automatically credited to your account once your order is completed and can be redeemed for discounts on future purchases at checkout.
            </p>
          </div>
        </SheetContent>
      </Sheet>

      {/* Bottom Sheet for Chat with Store Owner */}
      <Sheet open={chatSheetOpen} onOpenChange={setChatSheetOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-3xl border-0 px-5 pb-[calc(1.4rem+env(safe-area-inset-bottom))] pt-2"
        >
          <SheetHeader className="pb-2 text-center">
            <SheetTitle className="flex items-center justify-center gap-2 text-base font-bold">
              <MessageCircle className="h-5 w-5 text-primary" />
              <span>Chat with Store Owner</span>
            </SheetTitle>
          </SheetHeader>
          <div className="space-y-3.5 pt-1">
            <p className="text-center text-xs leading-relaxed text-muted-foreground">
              Have a question about <span className="font-semibold text-foreground">{product?.name}</span>? Pick a quick question or type your own message below.
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {[
                "Is this item currently in stock?",
                "How long does delivery take?",
                "Can you share more product details?",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => openSellerChat(q)}
                  className="rounded-full bg-foreground/[0.06] px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-primary/15 hover:text-primary active:scale-95"
                >
                  {q}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    openSellerChat();
                  }
                }}
                placeholder="Ask the store owner anything..."
                className="h-11 min-w-0 flex-1 rounded-full bg-foreground/[0.06] px-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/40"
              />
              <button
                type="button"
                onClick={() => openSellerChat()}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-white shadow-sm transition active:scale-95 dark:text-neutral-950"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Chat</span>
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

type SpecStep =
  | { kind: "option"; index: number; name: string; values: { value: string; colorCode?: string }[] }
  | { kind: "quantity"; name: string };

/**
 * Inline Mobile Glassy Purchase Block + Separate Floating Dock on Scroll.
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

  // Completely independent states for Cart and Buy Now
  const [cartStatus, setCartStatus] = useState<ActionPhase>("idle");
  const [buyStatus, setBuyStatus] = useState<ActionPhase>("idle");

  // 14-second horizontal alternating switch ONLY when idle and nobody is touching/interacting
  const [spotlight, setSpotlight] = useState<"buy" | "cart">("buy");
  const [isInteracting, setIsInteracting] = useState(false);
  const idleResumeTimerRef = useRef<number | null>(null);

  const markInteracting = useCallback((active: boolean) => {
    if (idleResumeTimerRef.current !== null) {
      window.clearTimeout(idleResumeTimerRef.current);
      idleResumeTimerRef.current = null;
    }
    if (active) {
      setIsInteracting(true);
    } else {
      // Keep auto-cycle paused for 6s after user finishes touching so it never flips unexpectedly
      idleResumeTimerRef.current = window.setTimeout(() => {
        setIsInteracting(false);
      }, 6000);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (idleResumeTimerRef.current !== null) {
        window.clearTimeout(idleResumeTimerRef.current);
      }
    };
  }, []);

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
    if (
      !canShowBoth ||
      reducedMotion ||
      isInteracting ||
      cartStatus !== "idle" ||
      buyStatus !== "idle"
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setSpotlight((prev) => (prev === "buy" ? "cart" : "buy"));
    }, 14000);
    return () => window.clearInterval(id);
  }, [canShowBoth, reducedMotion, isInteracting, cartStatus, buyStatus]);

  // Show separate floating dock ONLY after scrolling past inline block, hide when Reviews tab/section is active
  useEffect(() => {
    let frame = 0;
    const evaluate = () => {
      frame = 0;
      const anchor = inlineAnchorRef.current;
      if (!anchor) return;
      const scrolledPastInline = anchor.getBoundingClientRect().bottom < 0;

      const reviewsEl = document.getElementById("reviews");
      const reviewsVisible =
        reviewsEl &&
        reviewsEl.offsetParent !== null &&
        reviewsEl.getBoundingClientRect().top <= window.innerHeight - 40;
      const footerEl = document.querySelector("footer");
      const reachedFooter = footerEl
        ? footerEl.getBoundingClientRect().top <= window.innerHeight - 40
        : false;

      const next = scrolledPastInline && !reviewsVisible && !reachedFooter;
      setShowFloatingDock((prev) => (prev === next ? prev : next));
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(evaluate);
    };

    evaluate();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("storify:product-tab-change", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("storify:product-tab-change", schedule);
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

  const triggerCartAction = async () => {
    if (purchaseShut || cartStatus !== "idle") return;
    markInteracting(true);
    const rect = cartBtnRef.current?.getBoundingClientRect();
    setCartStatus("loading");
    try {
      await handleAddToCart();
      setCartStatus("done");
      if (rect) {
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
        setCartStatus("idle");
        markInteracting(false);
      }, 1600);
    } catch {
      setCartStatus("idle");
      markInteracting(false);
    }
  };

  const triggerBuyAction = async () => {
    if (purchaseShut || buyStatus !== "idle") return;
    markInteracting(true);
    setBuyStatus("loading");
    try {
      await handleBuyNow();
      setBuyStatus("done");
      window.setTimeout(() => {
        setBuyStatus("idle");
        markInteracting(false);
      }, 1800);
    } catch {
      setBuyStatus("idle");
      markInteracting(false);
    }
  };

  const swipeLabel = preorderPurchase ? "Swipe to Pre-Order" : "Swipe to Buy Now";

  /**
   * Shared Cart + Swipe-to-Buy-Now bar:
   * - Unclipped padding (`py-1 px-0.5 overflow-visible`) so shadows/borders NEVER look cut off.
   * - When an icon is small (collapsed 52px circle), the FIRST tap expands it; action runs only once expanded.
   * - "Go to Cart" shows clean full text without a quantity badge cutting it off.
   */
  const renderActionRow = (attachCartRef: boolean) => {
    if (quoteOnly) {
      return (
        <QuoteButton className="h-[52px] w-full rounded-full text-sm font-bold" />
      );
    }

    const cartExpanded = spotlight === "cart" && canShowBoth;
    const showCartSlot = sty.actions !== "buy" && !preorderPurchase;
    const showBuySlot = sty.actions !== "cart" || preorderPurchase;

    return (
      <div
        className="w-full overflow-visible px-0.5 py-1"
        onPointerDown={() => markInteracting(true)}
        onPointerUp={() => markInteracting(false)}
      >
        <div className="flex w-full items-center gap-2">
          {/* LEFT SLOT: Cart — smoothly morphs between 52px icon circle and expanded Cart pill, keeping the Cart icon in place */}
          {showCartSlot ? (
            <motion.div
              layout
              transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "flex h-[52px] items-center gap-1.5",
                cartExpanded || !showBuySlot ? "min-w-0 flex-1" : "w-[52px] shrink-0",
              )}
            >
              {cartExpanded && isInCart ? (
                <>
                  <motion.button
                    layout
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      router.push("/cart");
                    }}
                    style={HEADER_GLASS_STYLE}
                    className={cn(
                      "relative flex h-[52px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold tracking-tight text-foreground transition",
                      HEADER_GLASS_CLASS,
                    )}
                  >
                    <ShoppingCart className="h-4 w-4 shrink-0 text-primary" />
                    <span className="whitespace-nowrap">Go to Cart</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  </motion.button>

                  <motion.button
                    layout
                    ref={attachCartRef ? cartBtnRef : undefined}
                    type="button"
                    whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      void triggerCartAction();
                    }}
                    disabled={purchaseShut || isAddingToCart || cartStatus !== "idle"}
                    style={cartStatus === "done" ? undefined : HEADER_GLASS_STYLE}
                    className={cn(
                      "relative flex h-[52px] shrink-0 items-center justify-center gap-1 rounded-full px-3 text-xs font-bold tracking-tight transition disabled:opacity-60",
                      cartStatus === "done"
                        ? "border border-emerald-400/50 bg-emerald-500 text-white"
                        : cn(HEADER_GLASS_CLASS, "text-foreground"),
                    )}
                  >
                    {cartStatus === "loading" ? (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    ) : cartStatus === "done" ? (
                      <Check className="h-4 w-4 text-white" strokeWidth={3} />
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5 shrink-0 text-primary" />
                        <span className="whitespace-nowrap">Add More!</span>
                      </>
                    )}
                  </motion.button>
                </>
              ) : (
                <motion.button
                  layout
                  ref={attachCartRef ? cartBtnRef : undefined}
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    markInteracting(true);
                    if (!cartExpanded && canShowBoth) {
                      setSpotlight("cart");
                      markInteracting(false);
                    } else {
                      void triggerCartAction();
                    }
                  }}
                  disabled={purchaseShut || isAddingToCart || cartStatus !== "idle"}
                  aria-label={
                    !cartExpanded && canShowBoth
                      ? "Expand Add to Cart"
                      : "Add to Cart"
                  }
                  style={cartStatus === "done" ? undefined : HEADER_GLASS_STYLE}
                  className={cn(
                    "relative flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[13.5px] font-bold tracking-tight transition disabled:opacity-60",
                    cartExpanded || !showBuySlot ? "px-4" : "px-0",
                    cartStatus === "done"
                      ? "border border-emerald-400/50 bg-emerald-500 text-white shadow-[0_6px_22px_rgba(16,185,129,0.35)]"
                      : cn(HEADER_GLASS_CLASS, "text-foreground"),
                  )}
                >
                  {cartStatus === "loading" ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" />
                  ) : cartStatus === "done" ? (
                    <Check className="h-4 w-4 shrink-0 text-white" strokeWidth={3} />
                  ) : (
                    <ShoppingCart
                      className={cn(
                        "h-[18px] w-[18px] shrink-0",
                        cartExpanded ? "text-primary" : "text-foreground",
                      )}
                    />
                  )}
                  {(cartExpanded || !showBuySlot) ? (
                    <span className="truncate whitespace-nowrap">
                      {cartStatus === "loading"
                        ? "Adding..."
                        : cartStatus === "done"
                          ? "Added!"
                          : "Add to Cart"}
                    </span>
                  ) : null}
                  {!cartExpanded && isInCart && cartStatus === "idle" ? (
                    <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white shadow-sm tabular-nums dark:text-neutral-950">
                      {inCartQuantity > 999 ? "999+" : inCartQuantity}
                    </span>
                  ) : null}
                </motion.button>
              )}
            </motion.div>
          ) : null}

          {/* RIGHT SLOT: Buy Now — smoothly morphs between expanded Swipe-to-Buy track and 52px Zap circle, keeping the Zap icon in place */}
          {showBuySlot ? (
            <motion.div
              layout
              transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "flex h-[52px] items-center",
                !cartExpanded ? "min-w-0 flex-1" : "w-[52px] shrink-0",
              )}
            >
              {!cartExpanded ? (
                <SwipeToBuyControl
                  label={swipeLabel}
                  disabled={purchaseShut}
                  status={buyStatus}
                  isPreorder={preorderPurchase}
                  accentBg={
                    preorderPurchase
                      ? sty.preorderBackground || "#2563eb"
                      : sty.buyBackground || undefined
                  }
                  accentColor={
                    preorderPurchase ? sty.preorderColor || "#ffffff" : undefined
                  }
                  onInteractionChange={markInteracting}
                  onConfirm={triggerBuyAction}
                />
              ) : (
                <motion.button
                  layout
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.92 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    markInteracting(true);
                    setSpotlight("buy");
                    markInteracting(false);
                  }}
                  disabled={purchaseShut || buyStatus !== "idle"}
                  aria-label="Expand Buy Now"
                  style={buyStatus === "done" ? undefined : HEADER_GLASS_STYLE}
                  className={cn(
                    "relative flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full transition disabled:opacity-60",
                    buyStatus === "done"
                      ? "border border-emerald-400/50 bg-emerald-500 text-white"
                      : cn(HEADER_GLASS_CLASS),
                  )}
                >
                  {buyStatus === "loading" ? (
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  ) : buyStatus === "done" ? (
                    <Check className="h-5 w-5 text-white" strokeWidth={3} />
                  ) : (
                    <span className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-primary shadow-[0_3px_10px_rgba(0,0,0,0.2)]">
                      <Zap
                        className="h-[18px] w-[18px] fill-current text-white dark:text-neutral-950"
                        strokeWidth={2.2}
                      />
                    </span>
                  )}
                </motion.button>
              )}
            </motion.div>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* 1. INLINE (Unpinned) Mobile Purchase Block */}
      <div
        ref={inlineAnchorRef}
        className="flex w-full flex-col gap-1.5 xl:hidden"
      >
        {/* Boxless Color / Size / Attributes Horizontal Scroll Selector */}
        {activeStep ? (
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
                            style={
                              selected && swatch
                                ? {
                                    backgroundColor: `color-mix(in srgb, ${swatch} 20%, transparent)`,
                                    borderColor: swatch,
                                  }
                                : undefined
                            }
                            className={cn(
                              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-all active:scale-95",
                              selected
                                ? swatch
                                  ? "text-foreground shadow-xs"
                                  : "border-primary/50 bg-primary/15 text-primary shadow-xs"
                                : "border-transparent bg-foreground/[0.07] text-foreground/85 hover:bg-foreground/12",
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

        {/* Inline Cart + Swipe-to-Buy-Now Row */}
        <div className="w-full">{renderActionRow(true)}</div>

        {/* Boxless 10s Rotating Info Line */}
        {!quoteOnly ? (
          <RotatingInfoLine
            amount={displayedPrice * quantity}
            preorderPurchase={preorderPurchase}
          />
        ) : null}
      </div>

      {/* Pinned floating dock disabled per user preference */}
    </>
  );
}
