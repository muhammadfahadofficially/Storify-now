"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export interface UseScrollRevealOptions {
  /** When false, chrome stays permanently visible. Default: true. */
  enabled?: boolean;
  /** Scroll distance from top (px) where chrome always stays visible. Default: 48. */
  topOffset?: number;
  /** Minimum scroll delta (px) before toggling visibility. Default: 8. */
  threshold?: number;
}

export interface ScrollRevealState {
  visible: boolean;
  isAtTop: boolean;
}

/**
 * Shared scroll-reveal hook used by BOTH the mobile StoreHeader and the
 * StoreBottomNav TabBar so they hide together when scrolling down and
 * glide back in together when scrolling up or reaching the top.
 */
export function useScrollReveal({
  enabled = true,
  topOffset = 48,
  threshold = 8,
}: UseScrollRevealOptions = {}): ScrollRevealState {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [isAtTop, setIsAtTop] = useState(true);
  const lastYRef = useRef(0);
  const rafRef = useRef<number | null>(null);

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
          return;
        }

        const delta = currentY - lastYRef.current;
        if (Math.abs(delta) < threshold) return;

        if (delta > 0) {
          // Scrolling down -> hide both header & bottom nav
          setVisible(false);
        } else {
          // Scrolling up -> reveal both header & bottom nav
          setVisible(true);
        }
        lastYRef.current = currentY;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [enabled, topOffset, threshold]);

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
  // Matches optional locale prefix + /products/<non-empty-slug>
  return /^(?:\/[a-z]{2}(?:-[A-Z]{2})?)?\/products\/[^/]+\/?$/.test(clean);
}
