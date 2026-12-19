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
   * Optional idle timeout (ms). When > 0, if there is no screen tap or upward
   * scroll for this duration, the bar smoothly hides until the next clean tap
   * or upward scroll.
   */
  idleHideMs?: number;
}

export interface ScrollRevealState {
  visible: boolean;
  isAtTop: boolean;
}

/**
 * Shared scroll-reveal + smart gesture state machine used by BOTH the mobile
 * StoreHeader and the StoreBottomNav TabBar (v3.2.6):
 *
 * - Scrolling DOWN (up-to-down finger drag): hides immediately and NEVER flashes
 *   for even 0.1s on touchstart.
 * - Scrolling HORIZONTALLY (swiping carousels/categories): NEVER triggers show.
 * - Scrolling UP (down-to-up): reveals cleanly and starts idle auto-hide timer.
 * - Clean Screen Tap (no drag/scroll): reveals cleanly and starts idle auto-hide.
 * - Idle without touching: hides cleanly after `idleHideMs`.
 */
export function useScrollReveal({
  enabled = true,
  topOffset = 48,
  threshold = 8,
  idleHideMs = 0,
}: UseScrollRevealOptions = {}): ScrollRevealState {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [isAtTop, setIsAtTop] = useState(true);
  const lastYRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  // Always reveal chrome cleanly after a route change
  useEffect(() => {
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

    const scheduleIdleHide = () => {
      clearIdleTimer();
      if (idleHideMs > 0) {
        idleTimerRef.current = window.setTimeout(() => {
          setVisible(false);
        }, idleHideMs);
      }
    };

    // Kick off initial idle timer if configured
    scheduleIdleHide();

    // Gesture tracker: distinguishes clean taps from vertical scroll-down,
    // vertical scroll-up, and horizontal carousel swipes so touchstart NEVER
    // causes a 0.1s flash when scrolling down or swiping sideways.
    const gesture = {
      active: false,
      startX: 0,
      startY: 0,
      startTime: 0,
      moved: false,
      axis: "none" as "none" | "horizontal" | "vertical",
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      gesture.active = true;
      gesture.startX = touch.clientX;
      gesture.startY = touch.clientY;
      gesture.startTime = performance.now();
      gesture.moved = false;
      gesture.axis = "none";
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!gesture.active || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - gesture.startX;
      const dy = touch.clientY - gesture.startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (absX > 6 || absY > 6) {
        gesture.moved = true;
      }

      if (gesture.axis === "none" && (absX > 8 || absY > 8)) {
        gesture.axis = absX > absY ? "horizontal" : "vertical";
      }

      if (gesture.axis === "horizontal") {
        // Horizontal swipe (e.g. product/category rail): NEVER reveal bottom bar
        return;
      }

      if (gesture.axis === "vertical") {
        if (dy < -10) {
          // Finger moving UP -> page scrolling DOWN -> hide immediately, zero flash
          clearIdleTimer();
          setVisible(false);
        } else if (dy > 14) {
          // Finger moving DOWN -> page scrolling UP -> reveal cleanly
          setVisible(true);
          scheduleIdleHide();
        }
      }
    };

    const onTouchEnd = () => {
      if (!gesture.active) return;
      const elapsed = performance.now() - gesture.startTime;
      const wasCleanTap = !gesture.moved && gesture.axis === "none" && elapsed < 360;
      gesture.active = false;
      gesture.axis = "none";

      // Only reveal on a deliberate clean tap — never on a scroll-down or horizontal swipe
      if (wasCleanTap && idleHideMs > 0) {
        setVisible(true);
        scheduleIdleHide();
      }
    };

    const handleScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        const currentY = Math.max(0, window.scrollY || 0);
        const atTop = currentY <= topOffset;
        setIsAtTop(atTop);

        if (atTop) {
          setVisible(true);
          lastYRef.current = currentY;
          scheduleIdleHide();
          return;
        }

        const delta = currentY - lastYRef.current;
        if (Math.abs(delta) < threshold) return;

        if (delta > 0) {
          // Scrolling down -> stay strictly hidden
          clearIdleTimer();
          setVisible(false);
        } else {
          // Scrolling up -> reveal and restart idle timer
          setVisible(true);
          scheduleIdleHide();
        }
        lastYRef.current = currentY;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      clearIdleTimer();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [enabled, topOffset, threshold, idleHideMs]);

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
