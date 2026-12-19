"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useHeaderAmbientColor } from "@/components/store/header-breadcrumb-bridge";
import {
  extractImageAmbientPalette,
  type ImageAmbientPalette,
} from "@/lib/theme/image-ambient-color";

/**
 * Full-Screen Live Adaptive Glassy Page Background (Storify v3.2.7).
 *
 * - On Product Pages: adopts the currently selected product image's extracted colors
 *   (published live by `ProductAmbientBackdrop` as the shopper swipes photos or picks variants).
 * - On Home & Listing Pages with visible images: scans the most prominent image currently
 *   in the viewport and smoothly morphs the full-screen glassy ambient wash to match it.
 * - On Text / Utility Pages without colorful images (Accessibility, Cart, FAQ, Login, etc.):
 *   automatically adopts the store's Admin Panel Branding Primary Color (`var(--primary)`)
 *   so every page has an eye-catching, cohesive full-screen glassy backdrop.
 */
export function GlobalAmbientBackdrop() {
  const pathname = usePathname();
  const productPalette = useHeaderAmbientColor();
  const [viewportPalette, setViewportPalette] =
    useState<ImageAmbientPalette | null>(null);
  const lastScannedSrcRef = useRef<string | null>(null);

  // Scan the most prominent visible image in `<main>` on non-product pages
  useEffect(() => {
    if (typeof window === "undefined") return;
    // Product pages publish their own exact active-image palette via bridge
    if (productPalette) return;

    let cancelled = false;
    let timerId: number | null = null;

    const pickVisibleImageUrl = (): string | null => {
      const main = document.querySelector("main") ?? document.body;
      if (!main) return null;
      const imgs = Array.from(main.querySelectorAll<HTMLImageElement>("img"));
      if (imgs.length === 0) return null;

      const vh = window.innerHeight || 800;
      const vw = window.innerWidth || 400;
      const targetY = vh * 0.38;

      let bestSrc: string | null = null;
      let bestScore = 0;

      for (const img of imgs) {
        if (!img.complete || img.naturalWidth < 60 || img.naturalHeight < 60) {
          continue;
        }
        const rect = img.getBoundingClientRect();
        if (rect.width < 96 || rect.height < 96) continue;
        // Must overlap the visible viewport
        if (rect.bottom < 40 || rect.top > vh - 40) continue;
        if (rect.right < 0 || rect.left > vw) continue;

        const visibleHeight =
          Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
        const visibleWidth =
          Math.min(rect.right, vw) - Math.max(rect.left, 0);
        const visibleArea = Math.max(0, visibleHeight) * Math.max(0, visibleWidth);
        if (visibleArea < 8000) continue;

        const centerY = rect.top + rect.height / 2;
        const distPenalty = 1 + Math.abs(centerY - targetY) / vh;
        const score = visibleArea / distPenalty;

        const src = img.currentSrc || img.src;
        if (!src || src.startsWith("data:image/svg")) continue;

        if (score > bestScore) {
          bestScore = score;
          bestSrc = src;
        }
      }

      return bestSrc;
    };

    const runScan = () => {
      if (cancelled) return;
      const src = pickVisibleImageUrl();
      if (!src) {
        if (lastScannedSrcRef.current !== null) {
          lastScannedSrcRef.current = null;
          setViewportPalette(null);
        }
        return;
      }
      if (src === lastScannedSrcRef.current) return;
      lastScannedSrcRef.current = src;

      void extractImageAmbientPalette(src).then((next) => {
        if (cancelled) return;
        if (next) {
          setViewportPalette(next);
        }
      });
    };

    const scheduleScan = (delay = 360) => {
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(runScan, delay);
    };

    // Reset scanned cache on route navigation so new pages pick up immediately
    lastScannedSrcRef.current = null;
    setViewportPalette(null);
    scheduleScan(260);
    // Second pass after lazy images decode
    const secondPassId = window.setTimeout(runScan, 1100);

    const onScroll = () => scheduleScan(280);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      window.clearTimeout(secondPassId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname, productPalette]);

  const activePalette = productPalette ?? viewportPalette;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background"
    >
      {activePalette ? (
        <>
          {/* Top-left dominant color orb from active screen image */}
          <div
            className="absolute -left-[18%] -top-[14%] h-[58vh] w-[82vw] rounded-full blur-[84px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background: `radial-gradient(circle, rgb(${activePalette.primaryRgb} / 0.28) 0%, rgb(${activePalette.primaryRgb} / 0.10) 50%, transparent 78%)`,
            }}
          />
          {/* Right-middle secondary color orb */}
          <div
            className="absolute -right-[16%] top-[22%] h-[54vh] w-[76vw] rounded-full blur-[90px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background: `radial-gradient(circle, rgb(${activePalette.secondaryRgb} / 0.24) 0%, rgb(${activePalette.accentRgb} / 0.09) 54%, transparent 80%)`,
            }}
          />
          {/* Bottom-left soft accent wash so full screen feels glassy */}
          <div
            className="absolute -bottom-[14%] left-[8%] h-[46vh] w-[78vw] rounded-full blur-[92px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background: `radial-gradient(circle, rgb(${activePalette.accentRgb} / 0.20) 0%, rgb(${activePalette.primaryRgb} / 0.07) 52%, transparent 78%)`,
            }}
          />
        </>
      ) : (
        <>
          {/* Fallback for pages without colorful images: Admin Panel Branding Primary Color */}
          <div
            className="absolute -left-[16%] -top-[12%] h-[56vh] w-[84vw] rounded-full blur-[86px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background:
                "radial-gradient(circle, color-mix(in srgb, var(--primary) 26%, transparent) 0%, color-mix(in srgb, var(--primary) 10%, transparent) 50%, transparent 78%)",
            }}
          />
          <div
            className="absolute -right-[14%] top-[28%] h-[52vh] w-[74vw] rounded-full blur-[92px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background:
                "radial-gradient(circle, color-mix(in srgb, var(--primary) 20%, transparent) 0%, color-mix(in srgb, var(--primary) 7%, transparent) 54%, transparent 80%)",
            }}
          />
          <div
            className="absolute -bottom-[14%] left-[12%] h-[44vh] w-[74vw] rounded-full blur-[94px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background:
                "radial-gradient(circle, color-mix(in srgb, var(--primary) 18%, transparent) 0%, transparent 74%)",
            }}
          />
        </>
      )}
      {/* Subtle glassy sheen veil that keeps text crisp & readable in light & dark mode */}
      <div className="absolute inset-0 bg-background/45 backdrop-blur-[2px] dark:bg-background/55" />
    </div>
  );
}
