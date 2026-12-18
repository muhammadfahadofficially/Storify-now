"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export interface UseScrollRevealOptions {
  /** When false, chrome stays permanently visible. Default: true. */
  enabled?: boolean;
  /** Scroll distance from top (px) where chrome stays visible on scroll. Default: 48. */
  topOffset?: number;
  /** Minimum scroll delta (px) before toggling visibility. Default: 8. */
  threshold?: number;
  /**
   * Optional idle timeout (ms). When > 0, if there is no scroll or touch
   * interaction for this duration, the bar smoothly hides until the next
   * touch or upward scroll.
   */
  idleHideMs?: number;
}

export interface ScrollRevealState {
  visible: boolean;
  isAtTop: boolean;
}

/**
 * Shared scroll-reveal + optional idle auto-hide hook used by BOTH the mobile
 * StoreHeader and the StoreBottomNav TabBar so they hide together on scroll
 * down, glide back together on scroll up, and auto-hide cleanly when idle.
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

    const handleInteraction = () => {
      setVisible(true);
      scheduleIdleHide();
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
          // Scrolling down -> hide immediately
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
    if (idleHideMs > 0) {
      window.addEventListener("touchstart", handleInteraction, { passive: true });
      window.addEventListener("pointerdown", handleInteraction, { passive: true });
    }

    return () => {
      clearIdleTimer();
      window.removeEventListener("scroll", handleScroll);
      if (idleHideMs > 0) {
        window.removeEventListener("touchstart", handleInteraction);
        window.removeEventListener("pointerdown", handleInteraction);
      }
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
