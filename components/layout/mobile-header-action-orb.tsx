"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Moon, Share2, ShoppingCart, Sun } from "lucide-react";
import { CART_FLY_EVENT } from "@/components/layout/cart-fly-animator";
import { useCart } from "@/hooks/use-cart";
import { IconLibraryGlyph } from "@/lib/site-config/icon-library";
import type { HeaderSettings } from "@/lib/site-config/header-config";
import { cn } from "@/lib/utils";

export type MobileHeaderOrbAction = HeaderSettings["mobile"]["actions"][number];

type EffectiveAction =
  | MobileHeaderOrbAction
  | { id: "__share__"; type: "share"; icon: "share"; label: string; enabled: true };

interface MobileHeaderActionOrbProps {
  actions: MobileHeaderOrbAction[];
  isDark: boolean;
  isProductPage: boolean;
  showShareButton: boolean;
  size: "compact" | "normal" | "large";
  glassy: boolean;
  bgOpacity: number;
  cycleIntervalMs: number;
  surfaceStyle: CSSProperties;
  surfaceClassName: string;
  onToggleTheme: () => void;
  onOpenCart: () => void;
  onOpenMenu: () => void;
  onOpenSearch: () => void;
  onShare: () => void;
  onNavigate: (href: string) => void;
  locale: string;
}

const ORB_SIZE_CLASS: Record<"compact" | "normal" | "large", string> = {
  compact: "h-[52px] w-[52px]",
  normal: "h-14 w-14",
  large: "h-16 w-16",
};

const ORB_ICON_CLASS: Record<"compact" | "normal" | "large", string> = {
  compact: "h-[20px] w-[20px]",
  normal: "h-[22px] w-[22px]",
  large: "h-[24px] w-[24px]",
};

/**
 * Box 3 of the 3-box floating mobile header.
 * - Clean circle with ZERO dots/hints inside.
 * - Cycles automatically every 10s (configurable in Admin).
 * - Swipe UP or DOWN with finger to immediately switch to the next/previous icon.
 * - Tapping Search opens the centered search popup inside Box 2 instead of navigating to `/products`.
 */
export function MobileHeaderActionOrb({
  actions,
  isDark,
  isProductPage,
  showShareButton,
  size,
  glassy,
  bgOpacity,
  cycleIntervalMs,
  surfaceStyle,
  surfaceClassName,
  onToggleTheme,
  onOpenCart,
  onOpenMenu,
  onOpenSearch,
  onShare,
  onNavigate,
  locale,
}: MobileHeaderActionOrbProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const { totalItems } = useCart();
  const cartCount = typeof totalItems === "number" && totalItems > 0 ? totalItems : 0;

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [forcedCartUntil, setForcedCartUntil] = useState(false);
  const [cartBounceKey, setCartBounceKey] = useState(0);
  const pointerStartY = useRef<number | null>(null);
  const didSwipe = useRef(false);
  const timerResetKey = useRef(0);
  const [cycleTick, setCycleTick] = useState(0);

  const effectiveActions: EffectiveAction[] = (() => {
    const base = actions.filter((a) => a.enabled);
    if (isProductPage && showShareButton) {
      return [
        { id: "__share__", type: "share", icon: "share", label: "Share", enabled: true },
        ...base,
      ];
    }
    return base;
  })();

  const safeIndex =
    effectiveActions.length > 0
      ? ((activeIndex % effectiveActions.length) + effectiveActions.length) %
        effectiveActions.length
      : 0;
  const activeAction: EffectiveAction | undefined = forcedCartUntil
    ? { id: "__cart_fly__", type: "cart", icon: "cart", label: "Cart", enabled: true }
    : effectiveActions[safeIndex];

  // Listen for fly-to-cart events: switch Box 3 immediately to Cart with spring bounce & badge
  useEffect(() => {
    if (typeof window === "undefined") return;
    let restoreTimer: number | null = null;
    const onCartFly = () => {
      const cartIdx = effectiveActions.findIndex((a) => a.type === "cart");
      if (cartIdx >= 0) {
        setDirection(1);
        setActiveIndex(cartIdx);
        timerResetKey.current += 1;
        setCycleTick(timerResetKey.current);
      } else {
        setForcedCartUntil(true);
      }
      setCartBounceKey((k) => k + 1);
      if (restoreTimer !== null) window.clearTimeout(restoreTimer);
      restoreTimer = window.setTimeout(() => {
        setForcedCartUntil(false);
      }, 2800);
    };
    window.addEventListener(CART_FLY_EVENT, onCartFly);
    return () => {
      window.removeEventListener(CART_FLY_EVENT, onCartFly);
      if (restoreTimer !== null) window.clearTimeout(restoreTimer);
    };
  }, [effectiveActions]);

  // Auto-cycle every cycleIntervalMs (default 10,000ms = 10s)
  useEffect(() => {
    if (effectiveActions.length <= 1) return;
    const ms = Math.min(30000, Math.max(2000, Math.round(cycleIntervalMs || 10000)));
    const id = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % effectiveActions.length);
    }, ms);
    return () => window.clearInterval(id);
  }, [effectiveActions.length, cycleIntervalMs, cycleTick]);

  const stepIcon = (dir: 1 | -1) => {
    if (effectiveActions.length <= 1) return;
    setDirection(dir);
    setActiveIndex((prev) => (prev + dir + effectiveActions.length) % effectiveActions.length);
    timerResetKey.current += 1;
    setCycleTick(timerResetKey.current);
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    pointerStartY.current = e.clientY;
    didSwipe.current = false;
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (pointerStartY.current === null || didSwipe.current) return;
    const deltaY = e.clientY - pointerStartY.current;
    if (Math.abs(deltaY) >= 18) {
      didSwipe.current = true;
      stepIcon(deltaY < 0 ? 1 : -1);
    }
  };

  const handlePointerUp = () => {
    pointerStartY.current = null;
  };

  const runAction = (act: EffectiveAction) => {
    if (act.type === "share") {
      onShare();
      return;
    }
    if (act.type === "theme") {
      onToggleTheme();
      return;
    }
    if (act.type === "cart") {
      onOpenCart();
      return;
    }
    if (act.type === "menu") {
      onOpenMenu();
      return;
    }
    if (act.type === "search") {
      onOpenSearch();
      return;
    }
    const dest =
      act.type === "notifications"
        ? `/${locale}/account/notifications`
        : act.type === "wishlist"
          ? `/${locale}/account/wishlist`
          : act.type === "account"
            ? `/${locale}/account`
            : act.href
              ? /^https?:\/\//i.test(act.href)
                ? act.href
                : `/${locale}${act.href.startsWith("/") ? act.href : `/${act.href}`}`
              : `/${locale}`;
    onNavigate(dest);
  };

  const handleClick = () => {
    if (didSwipe.current) {
      didSwipe.current = false;
      return;
    }
    if (!activeAction) {
      onOpenMenu();
      return;
    }
    runAction(activeAction);
  };

  const renderGlyph = (act: EffectiveAction, iconClass: string) => {
    if (act.id === "__cart_fly__") {
      return <ShoppingCart className={iconClass} aria-hidden="true" />;
    }
    if (act.type === "share") {
      return <Share2 className={iconClass} aria-hidden="true" />;
    }
    if (act.type === "theme") {
      return isDark ? (
        <Sun className={iconClass} aria-hidden="true" />
      ) : (
        <Moon className={iconClass} aria-hidden="true" />
      );
    }
    return <IconLibraryGlyph name={act.icon} className={iconClass} />;
  };

  const showLiveCartBadge =
    cartCount > 0 &&
    (forcedCartUntil || activeAction?.type === "cart" || effectiveActions.some((a) => a.type === "cart"));

  return (
    <motion.button
      type="button"
      data-header-cart-orb=""
      animate={
        cartBounceKey > 0 && !reducedMotion
          ? { scale: [1, 1.18, 0.94, 1] }
          : undefined
      }
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      whileTap={reducedMotion ? undefined : { scale: 0.88 }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onClick={handleClick}
      aria-label={activeAction ? activeAction.label : "Menu"}
      style={surfaceStyle}
      className={cn(
        "relative isolate inline-flex shrink-0 touch-none select-none items-center justify-center rounded-full text-foreground",
        ORB_SIZE_CLASS[size],
        surfaceClassName,
        (glassy || bgOpacity < 100) && "backdrop-blur-xl",
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        {activeAction ? (
          <motion.span
            key={`${activeAction.id}-${activeAction.type === "theme" ? (isDark ? "d" : "l") : "i"}`}
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: direction > 0 ? 12 : -12, scale: 0.78 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: direction > 0 ? -12 : 12, scale: 0.78 }
            }
            transition={{ type: "spring", stiffness: 460, damping: 30 }}
            className="inline-flex items-center justify-center"
          >
            {renderGlyph(activeAction, ORB_ICON_CLASS[size])}
          </motion.span>
        ) : null}
      </AnimatePresence>

      {/* Live Cart Count Badge (> 0 only) */}
      {showLiveCartBadge ? (
        <span
          aria-label={`${cartCount} items in cart`}
          className="pointer-events-none absolute -right-0.5 -top-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#d64545] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-[#18181b]"
        >
          {cartCount > 99 ? "99+" : cartCount}
        </span>
      ) : null}
    </motion.button>
  );
}
