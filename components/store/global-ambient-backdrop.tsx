"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useHeaderAmbientColor } from "@/components/store/header-breadcrumb-bridge";
import {
  extractImageAmbientPalette,
  extractPaletteFromImageElement,
  type AmbientColorPalette,
} from "@/lib/theme/image-ambient-color";

function buildBackdropBackground(palette: AmbientColorPalette | null): string {
  if (!palette) {
    return [
      "radial-gradient(84% 64% at 14% 12%, color-mix(in srgb, var(--primary) 40%, transparent) 0%, color-mix(in srgb, var(--primary) 16%, transparent) 52%, transparent 82%)",
      "radial-gradient(78% 60% at 88% 38%, color-mix(in srgb, var(--primary) 30%, transparent) 0%, color-mix(in srgb, var(--primary) 10%, transparent) 52%, transparent 80%)",
      "radial-gradient(82% 56% at 48% 92%, color-mix(in srgb, var(--primary) 26%, transparent) 0%, transparent 80%)",
      "linear-gradient(165deg, color-mix(in srgb, var(--primary) 14%, transparent) 0%, color-mix(in srgb, var(--primary) 4%, transparent) 52%, color-mix(in srgb, var(--primary) 12%, transparent) 100%)",
    ].join(", ");
  }

  return [
    `radial-gradient(80% 60% at 15% 14%, rgb(${palette.primaryRgb} / 0.44) 0%, rgb(${palette.primaryRgb} / 0.18) 50%, transparent 82%)`,
    `radial-gradient(74% 56% at 88% 42%, rgb(${palette.secondaryRgb} / 0.36) 0%, rgb(${palette.accentRgb} / 0.14) 52%, transparent 80%)`,
    `radial-gradient(78% 52% at 46% 90%, rgb(${palette.accentRgb} / 0.30) 0%, transparent 78%)`,
    `linear-gradient(165deg, rgb(${palette.primaryRgb} / 0.14) 0%, rgb(${palette.secondaryRgb} / 0.08) 52%, rgb(${palette.accentRgb} / 0.12) 100%)`,
  ].join(", ");
}

function paletteKey(p: AmbientColorPalette | null): string {
  return p ? `${p.primaryRgb}|${p.secondaryRgb}|${p.accentRgb}` : "primary";
}

function shouldSkipDynamicScan(): boolean {
  if (typeof window === "undefined") return true;
  if (document.hidden) return true;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return true;
  // On mobile viewports, skip main-thread DOM image scanning & canvas palette extraction
  // during scroll so Chrome Android never drops frames or blanks on scroll-to-top.
  if (window.innerWidth < 768) return true;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  if (nav.connection?.saveData) return true;
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4) return true;
  return false;
}

/**
 * Lightweight Dual-Layer Crossfading Ambient Backdrop (Storify 3.4.1).
 *
 * - Uses fixed `inset-0` without oversized `120lvh` + `contain: strict` GPU layers
 *   that caused Chrome Android tile eviction / blank screens on scroll-to-top.
 * - Skips scroll-time DOM/canvas image scanning on mobile, reduced-motion,
 *   data-saver, and low-memory devices while still honoring product-page palettes.
 */
export function GlobalAmbientBackdrop() {
  const pathname = usePathname();
  const productPalette = useHeaderAmbientColor();
  const productPaletteRef = useRef<AmbientColorPalette | null>(productPalette);
  productPaletteRef.current = productPalette;

  const [viewportPalette, setViewportPalette] =
    useState<AmbientColorPalette | null>(null);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  const [layers, setLayers] = useState<{
    a: AmbientColorPalette | null;
    b: AmbientColorPalette | null;
    active: "a" | "b";
  }>({ a: null, b: null, active: "a" });

  const lastScannedSrcRef = useRef<string | null>(null);
  const lastScrollYRef = useRef<number>(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (shouldSkipDynamicScan()) {
      setViewportPalette(null);
      return;
    }

    let cancelled = false;
    let timerId: number | null = null;
    let idleId: number | null = null;

    const pickVisibleImage = (): HTMLImageElement | null => {
      const main = document.querySelector("main") ?? document.body;
      if (!main) return null;
      const imgs = main.querySelectorAll<HTMLImageElement>("img");
      if (imgs.length === 0) return null;

      const vh = window.innerHeight || 800;
      const vw = window.innerWidth || 400;
      const targetY = vh * 0.42;

      let bestImg: HTMLImageElement | null = null;
      let bestScore = 0;
      const limit = Math.min(imgs.length, 24);

      for (let i = 0; i < limit; i++) {
        const img = imgs[i];
        if (!img.complete || img.naturalWidth < 40 || img.naturalHeight < 40) {
          continue;
        }
        const rect = img.getBoundingClientRect();
        if (rect.width < 80 || rect.height < 80) continue;
        if (rect.bottom < 40 || rect.top > vh - 40) continue;
        if (rect.right < 0 || rect.left > vw) continue;

        const visibleHeight =
          Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
        const visibleWidth =
          Math.min(rect.right, vw) - Math.max(rect.left, 0);
        const visibleArea = Math.max(0, visibleHeight) * Math.max(0, visibleWidth);
        if (visibleArea < 6400) continue;

        const centerY = rect.top + rect.height / 2;
        const distRatio = Math.abs(centerY - targetY) / vh;
        const score = visibleArea / (1 + distRatio * 2.4);

        const src = img.currentSrc || img.src;
        if (!src || src.startsWith("data:image/svg")) continue;

        if (score > bestScore) {
          bestScore = score;
          bestImg = img;
        }
      }

      return bestImg;
    };

    const runScan = () => {
      if (cancelled || shouldSkipDynamicScan()) return;
      if (productPaletteRef.current) {
        setScrolledPastHero(false);
        return;
      }
      const y = window.scrollY || 0;
      const pastHero = y > 440;
      setScrolledPastHero(pastHero);

      const img = pickVisibleImage();
      if (!img) {
        lastScannedSrcRef.current = null;
        setViewportPalette(null);
        return;
      }

      const src = img.currentSrc || img.src;
      if (!src || src === lastScannedSrcRef.current) return;
      lastScannedSrcRef.current = src;

      const direct = extractPaletteFromImageElement(img);
      if (direct) {
        setViewportPalette(direct);
        return;
      }

      void extractImageAmbientPalette(src).then((next) => {
        if (cancelled) return;
        if (next) setViewportPalette(next);
      });
    };

    const scheduleScan = (delay = 450) => {
      if (timerId !== null) window.clearTimeout(timerId);
      if (idleId !== null && "cancelIdleCallback" in window) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
        idleId = null;
      }
      timerId = window.setTimeout(() => {
        if ("requestIdleCallback" in window) {
          idleId = (
            window as Window & {
              requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
            }
          ).requestIdleCallback(runScan, { timeout: 1000 });
        } else {
          runScan();
        }
      }, delay);
    };

    lastScannedSrcRef.current = null;
    lastScrollYRef.current = window.scrollY || 0;
    setViewportPalette(null);
    setScrolledPastHero((window.scrollY || 0) > 440);
    scheduleScan(350);

    const onScroll = () => {
      if (productPaletteRef.current || document.hidden) return;
      const currentY = window.scrollY || 0;
      if (Math.abs(currentY - lastScrollYRef.current) < 120) return;
      lastScrollYRef.current = currentY;
      scheduleScan(550);
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
      if (idleId !== null && "cancelIdleCallback" in window) {
        (window as Window & { cancelIdleCallback: (id: number) => void }).cancelIdleCallback(idleId);
      }
      window.removeEventListener("scroll", onScroll);
    };
  }, [pathname]);

  const targetPalette =
    productPalette && !scrolledPastHero
      ? productPalette
      : viewportPalette ?? productPalette;

  const targetKey = paletteKey(targetPalette);

  useEffect(() => {
    setLayers((prev) => {
      const currentPalette = prev.active === "a" ? prev.a : prev.b;
      if (paletteKey(currentPalette) === targetKey) return prev;
      if (prev.active === "a") {
        return { a: prev.a, b: targetPalette, active: "b" };
      }
      return { a: targetPalette, b: prev.b, active: "a" };
    });
  }, [targetKey, targetPalette]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background"
    >
      <div
        className="absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none"
        style={{
          opacity: layers.active === "a" ? 1 : 0,
          backgroundImage: buildBackdropBackground(layers.a),
        }}
      />
      <div
        className="absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none"
        style={{
          opacity: layers.active === "b" ? 1 : 0,
          backgroundImage: buildBackdropBackground(layers.b),
        }}
      />
    </div>
  );
}
