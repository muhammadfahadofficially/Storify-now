"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Star, Store, Users, X, ShoppingBag } from "lucide-react";
import Link from "@/components/language/link";
import { useRouter } from "@/hooks/use-locale-navigation";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import { useAppSettings } from "@/providers/app-settings-provider";
import { cn } from "@/lib/utils";
import type { TopVendorCard } from "@/lib/storefront/section-data/top-vendors";

interface ClosingTilesProps {
  vendors: TopVendorCard[];
  locale: string;
  className?: string;
}

interface SpherePoint {
  key: string;
  vendor: TopVendorCard;
  x: number;
  y: number;
  z: number;
}

function formatCompact(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

/**
 * 3D interactive sphere of real marketplace vendor logos/DPs with a
 * swipe-to-build CTA and a centered modal dialog preview on tile click.
 */
export function ClosingTiles({ vendors, locale, className }: ClosingTilesProps) {
  const router = useRouter();
  const { faviconUrl, logoUrl, siteName } = useAppSettings();
  const appIcon = faviconUrl || logoUrl || "";

  const [selectedVendor, setSelectedVendor] = useState<TopVendorCard | null>(null);
  const [rotation, setRotation] = useState({ rx: -0.18, ry: 0 });
  const [isDraggingSphere, setIsDraggingSphere] = useState(false);

  // Swipe-to-build CTA state
  const swipeTrackRef = useRef<HTMLDivElement | null>(null);
  const [swipeX, setSwipeX] = useState(0);
  const [swipingCta, setSwipingCta] = useState(false);
  const swipeStartRef = useRef<{ x: number; max: number } | null>(null);

  // Dragging refs for 3D sphere
  const sphereDragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    baseRx: number;
    baseRy: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    baseRx: -0.18,
    baseRy: 0,
  });

  // Build Fibonacci sphere coordinates (at least 18 tiles for a lush 3D globe)
  const points = useMemo<SpherePoint[]>(() => {
    if (!vendors.length) return [];
    const targetCount = Math.min(28, Math.max(18, vendors.length));
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const result: SpherePoint[] = [];

    for (let i = 0; i < targetCount; i++) {
      const y = 1 - (i / Math.max(1, targetCount - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;
      const vendor = vendors[i % vendors.length];
      result.push({
        key: `${vendor.id}-${i}`,
        vendor,
        x,
        y,
        z,
      });
    }
    return result;
  }, [vendors]);

  // Smooth auto-rotation paused while dragging or when modal is open
  useEffect(() => {
    if (!points.length || selectedVendor || isDraggingSphere) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(48, now - last);
      last = now;
      setRotation((prev) => ({
        rx: prev.rx,
        ry: prev.ry + dt * 0.00038,
      }));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [points.length, selectedVendor, isDraggingSphere]);

  // Close center modal on Escape
  useEffect(() => {
    if (!selectedVendor) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedVendor(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedVendor]);

  const handleSpherePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      sphereDragRef.current = {
        active: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        baseRx: rotation.rx,
        baseRy: rotation.ry,
      };
      setIsDraggingSphere(true);
    },
    [rotation.rx, rotation.ry],
  );

  const handleSpherePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const state = sphereDragRef.current;
      if (!state.active) return;
      const dx = e.clientX - state.startX;
      const dy = e.clientY - state.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        state.moved = true;
      }
      setRotation({
        rx: Math.max(-0.85, Math.min(0.85, state.baseRx - dy * 0.0065)),
        ry: state.baseRy + dx * 0.0075,
      });
    },
    [],
  );

  const handleSpherePointerUp = useCallback(() => {
    sphereDragRef.current.active = false;
    setIsDraggingSphere(false);
  }, []);

  // Swipe-to-build handlers
  const handleSwipeStart = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const track = swipeTrackRef.current;
    if (!track) return;
    const max = Math.max(40, track.clientWidth - 52);
    swipeStartRef.current = { x: e.clientX, max };
    setSwipingCta(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const handleSwipeMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const st = swipeStartRef.current;
    if (!st) return;
    const delta = Math.max(0, Math.min(st.max, e.clientX - st.x));
    setSwipeX(delta);
  }, []);

  const handleSwipeEnd = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const st = swipeStartRef.current;
      swipeStartRef.current = null;
      setSwipingCta(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (!st) return;
      const delta = Math.max(0, e.clientX - st.x);
      if (delta >= st.max * 0.62 || delta < 6) {
        // Trigger navigation on full swipe OR clean tap
        setSwipeX(st.max);
        router.push("/become-vendor");
        window.setTimeout(() => setSwipeX(0), 450);
      } else {
        setSwipeX(0);
      }
    },
    [router],
  );

  if (!vendors.length) return null;

  const cosY = Math.cos(rotation.ry);
  const sinY = Math.sin(rotation.ry);
  const cosX = Math.cos(rotation.rx);
  const sinX = Math.sin(rotation.rx);

  const radius = 124;

  const projected = points
    .map((pt) => {
      // Rotate around Y
      const x1 = pt.x * cosY - pt.z * sinY;
      const z1 = pt.x * sinY + pt.z * cosY;
      // Rotate around X
      const y2 = pt.y * cosX - z1 * sinX;
      const z2 = pt.y * sinX + z1 * cosX;
      const depth = (z2 + 1) / 2; // 0 (back) .. 1 (front)
      return {
        ...pt,
        sx: x1 * radius,
        sy: y2 * radius,
        z2,
        scale: 0.56 + depth * 0.52,
        opacity: 0.28 + depth * 0.72,
      };
    })
    .sort((a, b) => a.z2 - b.z2);

  return (
    <section className={cn("py-8 sm:py-12", className)}>
      <div className="container mx-auto px-4">
        <div className="relative overflow-hidden rounded-3xl border border-border/50 bg-background/70 px-5 py-8 shadow-sm backdrop-blur-md sm:px-8 sm:py-12">
          {/* Soft ambient glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl"
          />

          <div className="relative mx-auto flex max-w-2xl flex-col items-center text-center">
            {/* 3D Interactive Vendor Sphere */}
            <div
              onPointerDown={handleSpherePointerDown}
              onPointerMove={handleSpherePointerMove}
              onPointerUp={handleSpherePointerUp}
              onPointerCancel={handleSpherePointerUp}
              onPointerLeave={handleSpherePointerUp}
              className="relative flex h-[280px] w-full max-w-[320px] select-none items-center justify-center touch-none cursor-grab active:cursor-grabbing sm:h-[310px]"
              aria-label="Explore marketplace stores"
            >
              {projected.map((tile) => {
                const initial =
                  tile.vendor.storeName.trim().charAt(0).toUpperCase() || "S";
                return (
                  <button
                    key={tile.key}
                    type="button"
                    onClick={() => {
                      if (!sphereDragRef.current.moved) {
                        setSelectedVendor(tile.vendor);
                      }
                    }}
                    title={tile.vendor.storeName}
                    aria-label={`Preview ${tile.vendor.storeName}`}
                    style={{
                      transform: `translate3d(${tile.sx.toFixed(1)}px, ${tile.sy.toFixed(1)}px, 0) scale(${tile.scale.toFixed(3)})`,
                      opacity: tile.opacity,
                      zIndex: Math.round((tile.z2 + 2) * 20),
                    }}
                    className="absolute flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-white/60 bg-background/90 shadow-md transition-shadow hover:ring-2 hover:ring-primary/60 dark:border-white/15 sm:h-14 sm:w-14"
                  >
                    {tile.vendor.logo ? (
                      <AppImage
                        src={tile.vendor.logo}
                        alt={tile.vendor.storeName}
                        width={56}
                        height={56}
                        className="h-full w-full object-cover pointer-events-none"
                      />
                    ) : (
                      <span className="grid h-full w-full place-items-center bg-primary/15 text-sm font-bold text-primary">
                        {initial}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Center Storify App Icon Avatar */}
              <div className="pointer-events-none relative z-30 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-background bg-background/95 shadow-lg ring-4 ring-primary/15">
                {appIcon ? (
                  <AppImage
                    src={appIcon}
                    alt={siteName || "Storify"}
                    width={64}
                    height={64}
                    className="h-full w-full object-contain p-1.5"
                  />
                ) : (
                  <Store className="h-7 w-7 text-primary" />
                )}
              </div>
            </div>

            {/* Heading */}
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Let’s build yours
            </h2>

            {/* Swipe-to-Build CTA Pill */}
            <div className="mt-5 w-full max-w-[300px]">
              <div
                ref={swipeTrackRef}
                className="relative flex h-13 items-center rounded-full border border-border/60 bg-muted/60 p-1.5 shadow-inner backdrop-blur-md"
              >
                <button
                  type="button"
                  onPointerDown={handleSwipeStart}
                  onPointerMove={handleSwipeMove}
                  onPointerUp={handleSwipeEnd}
                  onPointerCancel={handleSwipeEnd}
                  style={{
                    transform: `translate3d(${swipeX}px, 0, 0)`,
                    transition: swipingCta
                      ? "none"
                      : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                  aria-label="Get it Now - Swipe to Build your Shop Now"
                  className="z-10 inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-sm active:scale-[0.97]"
                >
                  <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Get it Now</span>
                </button>

                <Link
                  href="/become-vendor"
                  className="pointer-events-auto flex-1 truncate px-2 text-center text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Swipe to Build your Shop Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Centered Store Preview Modal Dialog (never a bottom sheet) */}
      {selectedVendor ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="closing-tile-store-title"
          onClick={() => setSelectedVendor(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-in fade-in-0 duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-3xl border border-border/60 bg-background/95 p-6 text-center shadow-2xl backdrop-blur-xl animate-in zoom-in-95 duration-200"
          >
            <button
              type="button"
              onClick={() => setSelectedVendor(null)}
              aria-label="Close store preview"
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-muted/70 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-primary/20 bg-muted shadow-md">
              {selectedVendor.logo ? (
                <AppImage
                  src={selectedVendor.logo}
                  alt={selectedVendor.storeName}
                  width={80}
                  height={80}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-2xl font-bold text-primary">
                  {selectedVendor.storeName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <h3
              id="closing-tile-store-title"
              className="mt-4 text-lg font-bold tracking-tight text-foreground"
            >
              {selectedVendor.storeName}
            </h3>

            {selectedVendor.tagline ? (
              <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground sm:text-sm">
                {selectedVendor.tagline}
              </p>
            ) : null}

            <div className="mt-5 grid grid-cols-3 divide-x divide-border/60 rounded-2xl border border-border/50 bg-muted/40 py-2.5">
              <div className="flex flex-col items-center px-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground sm:text-sm">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {selectedVendor.rating > 0
                    ? selectedVendor.rating.toFixed(1)
                    : "New"}
                </span>
                <span className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                  Rating
                </span>
              </div>
              <div className="flex flex-col items-center px-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground sm:text-sm">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  {formatCompact(selectedVendor.followerCount)}
                </span>
                <span className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                  Followers
                </span>
              </div>
              <div className="flex flex-col items-center px-2">
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground sm:text-sm">
                  <ShoppingBag className="h-3.5 w-3.5 text-emerald-500" />
                  {formatCompact(selectedVendor.unitsSold)}
                </span>
                <span className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                  Sold
                </span>
              </div>
            </div>

            <Button asChild className="mt-5 h-11 w-full rounded-xl font-semibold">
              <Link
                href={`/${locale}/vendors/${selectedVendor.slug}`}
                onClick={() => setSelectedVendor(null)}
              >
                View full profile
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export { ClosingTiles as ClosingTilesSphere };
