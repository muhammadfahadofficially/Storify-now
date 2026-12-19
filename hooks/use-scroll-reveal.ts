"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export interface UseScrollRevealOptions {
  /** When false, chrome stays permanently visible. Default: true. */
  enabled?: boolean;
  /** Scroll distance from top (px) where chrome stays visible on scroll. Default: 48. */
  topOffset?: number;
  /** Minimum vertical scroll delta (px) before toggling visibility. Default: 8. */
  threshold?: number;
  /**
   * Optional idle timeout (ms). When > 0, if there is no upward scroll for this
   * duration, the bar smoothly hides until the next down-to-up scroll.
   */
  idleHideMs?: number;
  /**
   * Optional stagger delay (ms) before showing.
   * Used to choreograph Bottom Nav FIRST (0ms) -> Header SECOND (160ms).
   */
  showDelayMs?: number;
  /**
   * Optional stagger delay (ms) before hiding.
   * Used to choreograph Header FIRST (0ms) -> Bottom Nav SECOND (160ms).
   */
  hideDelayMs?: number;
  /**
   * Optional window CustomEvent name (e.g. "storify:cart-fly") that temporarily
   * reveals this bar smoothly even if currently scrolled down.
   */
  revealOnEvent?: string;
}

export interface ScrollRevealState {
  visible: boolean;
  isAtTop: boolean;
}

/**
 * Shared choreographed scroll-reveal state machine used by BOTH mobile
 * StoreHeader and StoreBottomNav TabBar (Storify v3.2.7):
 *
 * - Strictly scroll-driven: a simple screen tap NEVER reveals the bar.
 * - Header touch immunity: touches starting inside `[data-sticky-header]` are
 *   completely ignored so header icon taps/swipes never trigger hide/show.
 * - Horizontal swipes (product/category carousels) NEVER trigger show/hide.
 * - Staggered Show order (down-to-up scroll): Bottom Nav FIRST, Header SECOND.
 * - Staggered Hide order (up-to-down scroll): Header FIRST, Bottom Nav SECOND.
 */
export function useScrollReveal({
  enabled = true,
  topOffset = 48,
  threshold = 8,
  idleHideMs = 0,
  showDelayMs = 0,
  hideDelayMs = 0,
  revealOnEvent,
}: UseScrollRevealOptions = {}): ScrollRevealState {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [isAtTop, setIsAtTop] = useState(true);
  const lastYRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const staggerTimerRef = useRef<number | null>(null);
  const eventRevealTimerRef = useRef<number | null>(null);
  const targetVisibleRef = useRef(true);

  // Always reveal chrome cleanly after a route change
  useEffect(() => {
    targetVisibleRef.current = true;
    setVisible(true);
    if (typeof window !== "undefined") {
      const y = Math.max(0, window.scrollY || 0);
      lastYRef.current = y;
      setIsAtTop(y <= topOffset);
    }
  }, [pathname, topOffset]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!enabled) {
      targetVisibleRef.current = true;
      setVisible(true);
      return;
    }

    lastYRef.current = Math.max(0, window.scrollY || 0);
    setIsAtTop(lastYRef.current <= topOffset);

    const clearIdleTimer = () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };

    const clearStaggerTimer = () => {
      if (staggerTimerRef.current !== null) {
        window.clearTimeout(staggerTimerRef.current);
        staggerTimerRef.current = null;
      }
    };

    const clearEventRevealTimer = () => {
      if (eventRevealTimerRef.current !== null) {
        window.clearTimeout(eventRevealTimerRef.current);
        eventRevealTimerRef.current = null;
      }
    };

    const applyVisibility = (nextVisible: boolean, immediate = false) => {
      if (targetVisibleRef.current === nextVisible && staggerTimerRef.current === null) {
        return;
      }
      targetVisibleRef.current = nextVisible;
      clearStaggerTimer();

      const delay = immediate ? 0 : nextVisible ? showDelayMs : hideDelayMs;
      if (delay <= 0) {
        setVisible(nextVisible);
      } else {
        staggerTimerRef.current = window.setTimeout(() => {
          staggerTimerRef.current = null;
          setVisible(nextVisible);
        }, delay);
      }
    };

    const scheduleIdleHide = () => {
      clearIdleTimer();
      if (idleHideMs > 0) {
        idleTimerRef.current = window.setTimeout(() => {
          applyVisibility(false);
        }, idleHideMs);
      }
    };

    scheduleIdleHide();

    // Gesture tracker: ignores header touches & horizontal swipes, never reveals on simple tap
    const gesture = {
      active: false,
      startX: 0,
      startY: 0,
      axis: "none" as "none" | "horizontal" | "vertical",
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const target = e.target as Element | null;
      // Ignore touches starting inside the sticky header so icon taps/swipes never glitch
      if (target?.closest?.("[data-sticky-header]")) {
        gesture.active = false;
        gesture.axis = "none";
        return;
      }
      const touch = e.touches[0];
      gesture.active = true;
      gesture.startX = touch.clientX;
      gesture.startY = touch.clientY;
      gesture.axis = "none";
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!gesture.active || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - gesture.startX;
      const dy = touch.clientY - gesture.startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (gesture.axis === "none" && (absX > 8 || absY > 8)) {
        gesture.axis = absX > absY ? "horizontal" : "vertical";
      }

      if (gesture.axis === "horizontal") {
        // Horizontal carousel swipe -> never reveal or hide
        return;
      }

      if (gesture.axis === "vertical") {
        if (dy < -10) {
          // Finger dragging UP -> scrolling DOWN -> hide cleanly
          clearIdleTimer();
          applyVisibility(false);
        } else if (dy > 14) {
          // Finger dragging DOWN -> scrolling UP -> reveal cleanly
          applyVisibility(true);
          scheduleIdleHide();
        }
      }
    };

    const onTouchEnd = () => {
      // Strictly NO tap-to-reveal: only down-to-up scrolling reveals chrome
      gesture.active = false;
      gesture.axis = "none";
    };

    const handleScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const currentY = Math.max(0, window.scrollY || 0);
        const atTop = currentY <= topOffset;
        setIsAtTop(atTop);

        if (atTop) {
          applyVisibility(true);
          lastYRef.current = currentY;
          scheduleIdleHide();
          return;
        }

        const delta = currentY - lastYRef.current;
        if (Math.abs(delta) < threshold) return;

        if (delta > 0) {
          // Scrolling down -> hide
          clearIdleTimer();
          applyVisibility(false);
        } else {
          // Scrolling up -> reveal
          applyVisibility(true);
          scheduleIdleHide();
        }
        lastYRef.current = currentY;
      });
    };

    const handleRevealEvent = () => {
      // Smoothly reveal the header when an item is added to cart while scrolled down
      clearEventRevealTimer();
      applyVisibility(true, true);
      if (window.scrollY > topOffset) {
        eventRevealTimerRef.current = window.setTimeout(() => {
          eventRevealTimerRef.current = null;
          if (window.scrollY > topOffset) {
            applyVisibility(false, false);
          }
        }, 2600);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    if (revealOnEvent) {
      window.addEventListener(revealOnEvent, handleRevealEvent);
    }

    return () => {
      clearIdleTimer();
      clearStaggerTimer();
      clearEventRevealTimer();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      if (revealOnEvent) {
        window.removeEventListener(revealOnEvent, handleRevealEvent);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [enabled, topOffset, threshold, idleHideMs, showDelayMs, hideDelayMs, revealOnEvent]);

  return { visible: enabled ? visible : true, isAtTop };
}

/**
 * Returns true when the current pathname is a product detail page
 * (e.g. `/en/products/air-max` or `/products/air-max`), and false for
 * the `/products` catalogue listing page itself.
 */
export function isProductDetailPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const clean = pathname.split("?")[0]?.split("#")[0] ?? "";
  return /^(?:\/[a-z]{2}(?:-[A-Z]{2})?)?\/products\/[^/]+\/?$/.test(clean);
}

/**
 * Returns true when the current pathname is the storefront home page
 * (e.g. `/` or `/en` or `/ur`).
 */
export function isHomePath(
  pathname: string | null | undefined,
  locale: string,
): boolean {
  if (!pathname) return true;
  const clean = (pathname.split("?")[0]?.split("#")[0] ?? "/").replace(/\/+$/, "") || "/";
  return clean === "/" || clean.toLowerCase() === `/${locale.toLowerCase()}`;
}
