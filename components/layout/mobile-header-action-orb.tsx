"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Moon, Share2, Sun, X } from "lucide-react";
import { useCart } from "@/hooks/use-cart";
import { IconLibraryGlyph } from "@/lib/site-config/icon-library";
import type { HeaderSettings } from "@/lib/site-config/header-config";
import { cn } from "@/lib/utils";

export type MobileHeaderOrbAction = HeaderSettings["mobile"]["actions"][number];

interface MobileHeaderActionOrbProps {
  actions: MobileHeaderOrbAction[];
  isDark: boolean;
  isProductPage: boolean;
  showShareButton: boolean;
  size: "compact" | "normal" | "large";
  glassy: boolean;
  bgOpacity: number;
  cycleIntervalMs: number;
  tapMode: "dock" | "direct";
  surfaceStyle: CSSProperties;
  surfaceClassName: string;
  onToggleTheme: () => void;
  onOpenCart: () => void;
  onOpenMenu: () => void;
  onShare: () => void;
  onNavigate: (href: string) => void;
  locale: string;
}

const ORB_SIZE_CLASS: Record<"compact" | "normal" | "large", string> = {
  compact: "h-12 w-12",
  normal: "h-14 w-14",
  large: "h-16 w-16",
};

const ORB_ICON_CLASS: Record<"compact" | "normal" | "large", string> = {
  compact: "h-[19px] w-[19px]",
  normal: "h-[21px] w-[21px]",
  large: "h-[23px] w-[23px]",
};

/**
 * Box 3 of the 3-box floating mobile header.
 * Exact same circular dimensions and glass surface as Box 1 (Logo/Home) and the Bottom Bar.
 * Cycles smoothly through all admin-configured action icons one by one (Cart with live count,
 * Search, Dark/Light mode, Menu, plus Share on product pages) and opens a sleek floating
 * quick-action dock on tap (or triggers directly when configured in Admin).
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
  tapMode,
  surfaceStyle,
  surfaceClassName,
  onToggleTheme,
  onOpenCart,
  onOpenMenu,
  onShare,
  onNavigate,
  locale,
}: MobileHeaderActionOrbProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const { totalItems } = useCart();
  const cartCount = typeof totalItems === "number" && totalItems > 0 ? totalItems : 0;

  const [dockOpen, setDockOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Build effective list: on product pages, include Share at the front if enabled
  const effectiveActions: Array<
    MobileHeaderOrbAction | { id: "__share__"; type: "share"; icon: "share"; label: string; enabled: true }
  > = (() => {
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
    effectiveActions.length > 0 ? activeIndex % effectiveActions.length : 0;
  const activeAction = effectiveActions[safeIndex];

  // Auto-cycle through configured icons one by one when dock is closed
  useEffect(() => {
    if (dockOpen || effectiveActions.length <= 1) return;
    const ms = Math.min(8000, Math.max(1200, Math.round(cycleIntervalMs || 2400)));
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % effectiveActions.length);
    }, ms);
    return () => window.clearInterval(id);
  }, [dockOpen, effectiveActions.length, cycleIntervalMs]);

  // Close quick dock on outside pointerdown or Escape
  useEffect(() => {
    if (!dockOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setDockOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDockOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dockOpen]);

  const runAction = (
    act:
      | MobileHeaderOrbAction
      | { id: "__share__"; type: "share"; icon: "share"; label: string; enabled: true },
  ) => {
    setDockOpen(false);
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
    const dest =
      act.type === "notifications"
        ? `/${locale}/account/notifications`
        : act.type === "search"
          ? `/${locale}/products`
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

  const renderGlyph = (
    act:
      | MobileHeaderOrbAction
      | { id: "__share__"; type: "share"; icon: "share"; label: string; enabled: true },
    iconClass: string,
  ) => {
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

  const handleOrbTap = () => {
    if (effectiveActions.length === 0) {
      onOpenMenu();
      return;
    }
    if (effectiveActions.length === 1) {
      runAction(effectiveActions[0]);
      return;
    }
    if (tapMode === "direct" && !dockOpen && activeAction) {
      runAction(activeAction);
      return;
    }
    setDockOpen((prev) => !prev);
  };

  const hasCartAction = effectiveActions.some((a) => a.type === "cart");

  return (
    <div ref={containerRef} className="relative shrink-0">
      {/* Main Box 3 Circle Button (exact same size & glass surface as Box 1) */}
      <motion.button
        type="button"
        whileTap={reducedMotion ? undefined : { scale: 0.9 }}
        onClick={handleOrbTap}
        aria-label={
          dockOpen
            ? "Close quick actions"
            : activeAction
              ? `${activeAction.label} (tap for quick actions)`
              : "Quick actions"
        }
        aria-expanded={tapMode === "dock" ? dockOpen : undefined}
        style={surfaceStyle}
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center rounded-full text-foreground",
          ORB_SIZE_CLASS[size],
          surfaceClassName,
          (glassy || bgOpacity < 100) && "backdrop-blur-xl",
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {dockOpen ? (
            <motion.span
              key="__close__"
              initial={reducedMotion ? false : { opacity: 0, scale: 0.7, rotate: -45 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.7, rotate: 45 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center justify-center"
            >
              <X className={ORB_ICON_CLASS[size]} aria-hidden="true" />
            </motion.span>
          ) : activeAction ? (
            <motion.span
              key={`${activeAction.id}-${activeAction.type === "theme" ? (isDark ? "d" : "l") : "i"}`}
              initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.78 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.78 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center justify-center"
            >
              {renderGlyph(activeAction, ORB_ICON_CLASS[size])}
            </motion.span>
          ) : null}
        </AnimatePresence>

        {/* Live Cart Count Badge (visible whenever cart > 0 and cart is in actions) */}
        {hasCartAction && cartCount > 0 && !dockOpen ? (
          <span
            aria-label={`${cartCount} items in cart`}
            className="pointer-events-none absolute -right-0.5 -top-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#d64545] px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white dark:ring-[#18181b]"
          >
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        ) : null}

        {/* Subtle active-position dot indicator when multiple icons cycle */}
        {!dockOpen && effectiveActions.length > 1 ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-[3px]"
          >
            {effectiveActions.slice(0, 5).map((act, idx) => (
              <span
                key={act.id}
                className={cn(
                  "h-[3px] rounded-full transition-all duration-300",
                  idx === safeIndex
                    ? "w-2 bg-foreground/80"
                    : "w-[3px] bg-foreground/25",
                )}
              />
            ))}
          </span>
        ) : null}
      </motion.button>

      {/* Floating Expanded Quick-Action Dock (matches exact glass surface & opacity) */}
      <AnimatePresence>
        {dockOpen ? (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.94 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={surfaceStyle}
            className={cn(
              "absolute right-0 top-[calc(100%+8px)] z-50 flex items-center gap-1 rounded-full p-1.5",
              surfaceClassName,
              (glassy || bgOpacity < 100) && "backdrop-blur-xl",
            )}
          >
            {effectiveActions.map((act) => (
              <motion.button
                key={act.id}
                type="button"
                whileTap={reducedMotion ? undefined : { scale: 0.88 }}
                onClick={() => runAction(act)}
                aria-label={act.label}
                title={act.label}
                className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/[0.08] active:bg-foreground/[0.12]"
              >
                {renderGlyph(act, "h-[19px] w-[19px]")}
                {act.type === "cart" && cartCount > 0 ? (
                  <span className="pointer-events-none absolute right-0.5 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d64545] px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white dark:ring-[#18181b]">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                ) : null}
              </motion.button>
            ))}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
