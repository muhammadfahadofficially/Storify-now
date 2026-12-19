"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useHeaderAmbientColor } from "@/components/store/header-breadcrumb-bridge";
import {
  extractImageAmbientPalette,
  type AmbientColorPalette,
} from "@/lib/theme/image-ambient-color";

/**
 * Full-Screen Live Adaptive Glassy Page Background (Storify v3.2.8).
 *
 * - On Product Pages: adopts the currently active front card image's extracted colors
 *   (published live by `ProductAmbientBackdrop` as you fan/swipe cards or change variants).
 * - On Home & Listing Pages with visible images: scans the most prominent visible image
 *   in the viewport and smoothly morphs the glowing glassy full-screen backdrop to match it.
 * - On Text / Utility Pages without colorful images (Accessibility, Cart, FAQ, Login, etc.):
 *   automatically adopts the store's Admin Panel Branding Primary Color (`var(--primary)`).
 */
export function GlobalAmbientBackdrop() {
  const pathname = usePathname();
  const productPalette = useHeaderAmbientColor();
  const [viewportPalette, setViewportPalette] =
    useState<AmbientColorPalette | null>(null);
  const lastScannedSrcRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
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
      const targetY = vh * 0.36;

      let bestSrc: string | null = null;
      let bestScore = 0;

      for (const img of imgs) {
        if (!img.complete || img.naturalWidth < 50 || img.naturalHeight < 50) {
          continue;
        }
        const rect = img.getBoundingClientRect();
        if (rect.width < 80 || rect.height < 80) continue;
        if (rect.bottom < 30 || rect.top > vh - 30) continue;
        if (rect.right < 0 || rect.left > vw) continue;

        const visibleHeight =
          Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
        const visibleWidth =
          Math.min(rect.right, vw) - Math.max(rect.left, 0);
        const visibleArea = Math.max(0, visibleHeight) * Math.max(0, visibleWidth);
        if (visibleArea < 6400) continue;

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

    const scheduleScan = (delay = 260) => {
      if (timerId !== null) window.clearTimeout(timerId);
      timerId = window.setTimeout(runScan, delay);
    };

    lastScannedSrcRef.current = null;
    setViewportPalette(null);
    scheduleScan(220);
    const secondPassId = window.setTimeout(runScan, 950);
    const thirdPassId = window.setTimeout(runScan, 2000);

    const onScroll = () => scheduleScan(220);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      window.clearTimeout(secondPassId);
      window.clearTimeout(thirdPassId);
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
          {/* Rich glowing top-left orb matching active screen/product image */}
          <div
            className="absolute -left-[22%] -top-[14%] h-[62vh] w-[92vw] rounded-full blur-[78px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background: `radial-gradient(circle, rgb(${activePalette.primaryRgb} / 0.42) 0%, rgb(${activePalette.primaryRgb} / 0.18) 48%, transparent 76%)`,
            }}
          />
          {/* Right-middle secondary glowing orb */}
          <div
            className="absolute -right-[18%] top-[20%] h-[58vh] w-[86vw] rounded-full blur-[84px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background: `radial-gradient(circle, rgb(${activePalette.secondaryRgb} / 0.36) 0%, rgb(${activePalette.accentRgb} / 0.16) 52%, transparent 78%)`,
            }}
          />
          {/* Bottom glowing accent wash for full-screen glassy atmosphere */}
          <div
            className="absolute -bottom-[14%] left-[4%] h-[50vh] w-[90vw] rounded-full blur-[86px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background: `radial-gradient(circle, rgb(${activePalette.accentRgb} / 0.30) 0%, rgb(${activePalette.primaryRgb} / 0.12) 52%, transparent 78%)`,
            }}
          />
        </>
      ) : (
        <>
          {/* Pages without colorful images: eye-catching Admin Branding Primary Color glow */}
          <div
            className="absolute -left-[20%] -top-[12%] h-[60vh] w-[92vw] rounded-full blur-[80px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background:
                "radial-gradient(circle, color-mix(in srgb, var(--primary) 38%, transparent) 0%, color-mix(in srgb, var(--primary) 16%, transparent) 50%, transparent 76%)",
            }}
          />
          <div
            className="absolute -right-[16%] top-[26%] h-[54vh] w-[82vw] rounded-full blur-[86px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background:
                "radial-gradient(circle, color-mix(in srgb, var(--primary) 30%, transparent) 0%, color-mix(in srgb, var(--primary) 12%, transparent) 54%, transparent 78%)",
            }}
          />
          <div
            className="absolute -bottom-[14%] left-[8%] h-[46vh] w-[84vw] rounded-full blur-[88px] transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              background:
                "radial-gradient(circle, color-mix(in srgb, var(--primary) 26%, transparent) 0%, transparent 74%)",
            }}
          />
        </>
      )}
    </div>
  );
}
