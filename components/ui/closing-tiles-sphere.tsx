"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Store } from "lucide-react";
import Link from "@/components/language/link";
import { AppImage } from "@/components/ui/app-image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAppSettings } from "@/providers/app-settings-provider";
import { cn } from "@/lib/utils";

export interface ClosingTileStore {
  id: string;
  storeName: string;
  slug: string;
  tagline?: string;
  logo?: string;
  banner?: string;
}

interface ClosingTilesSphereProps {
  stores: ClosingTileStore[];
  ctaHref?: string;
  className?: string;
}

/**
 * Interactive Closing Tiles Sphere showcase for real Storify stores.
 *
 * - Feeds real store profile images and metadata (no placeholder stock photos).
 * - Pauses orbit animation when offscreen, on hidden tabs, during pointer/touch
 *   interaction, or when `prefers-reduced-motion` is enabled.
 * - Clicking or activating any store tile opens a centered Dialog modal with
 *   real store details and a Next.js Link ("View full profile").
 */
export function ClosingTilesSphere({
  stores,
  ctaHref = "/become-vendor",
  className,
}: ClosingTilesSphereProps) {
  const { faviconUrl, logoUrl, storeName: appName } = useAppSettings();
  const appIconSrc = faviconUrl || logoUrl || "";

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedStore, setSelectedStore] = useState<ClosingTileStore | null>(null);
  const [rotation, setRotation] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const draggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartRotRef = useRef(0);
  const movedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries[0]?.isIntersecting ?? false);
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reducedMotion || !isVisible || isPaused || stores.length <= 1) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      if (!document.hidden && !draggingRef.current) {
        const dt = Math.min(50, now - last);
        setRotation((prev) => (prev + dt * 0.014) % 360);
      }
      last = now;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, isVisible, isPaused, stores.length]);

  if (stores.length === 0) return null;

  const visibleStores = stores.slice(0, 12);
  const count = visibleStores.length;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    movedRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartRotRef.current = rotation;
    setIsPaused(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 6) movedRef.current = true;
    setRotation((dragStartRotRef.current + dx * 0.35 + 360) % 360);
  };

  const onPointerUp = () => {
    draggingRef.current = false;
    setIsPaused(false);
  };

  return (
    <section
      ref={containerRef}
      className={cn(
        "relative mx-auto my-6 w-full max-w-6xl overflow-hidden px-4 py-10 sm:py-14",
        className,
      )}
      aria-label="Featured marketplace stores showcase"
    >
      <div className="relative mx-auto flex flex-col items-center rounded-[2rem] border border-border/50 bg-card/55 px-4 py-10 text-center shadow-sm backdrop-blur-xl sm:px-8 sm:py-14">
        <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
          Let&rsquo;s build yours
        </h2>

        {/* Interactive orbital tile stage */}
        <div
          className="relative mt-8 flex h-[230px] w-full max-w-2xl touch-pan-y select-none items-center justify-center sm:h-[270px]"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={() => {
            if (draggingRef.current) onPointerUp();
          }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {reducedMotion ? (
            <div className="flex w-full items-center gap-3 overflow-x-auto scrollbar-hide snap-x snap-mandatory px-2 py-4">
              {visibleStores.map((store) => (
                <button
                  key={store.id}
                  type="button"
                  onClick={() => setSelectedStore(store)}
                  className="group relative flex h-24 w-24 shrink-0 snap-center flex-col items-center justify-center overflow-hidden rounded-2xl border border-border/70 bg-background/90 shadow-sm transition hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  aria-label={`View ${store.storeName}`}
                >
                  {store.logo || store.banner ? (
                    <AppImage
                      src={store.logo || store.banner || ""}
                      alt={store.storeName}
                      width={96}
                      height={96}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Store className="h-7 w-7 text-primary" />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="relative h-full w-full" style={{ perspective: "900px" }}>
              {visibleStores.map((store, idx) => {
                const angleDeg = (idx * (360 / count) + rotation) % 360;
                const rad = (angleDeg * Math.PI) / 180;
                const xPct = Math.sin(rad) * 38;
                const zVal = Math.cos(rad); // -1 (back) .. +1 (front)
                const yPct = Math.sin(rad * 2) * 10;
                const scale = 0.66 + (zVal + 1) * 0.2;
                const opacity = 0.35 + (zVal + 1) * 0.325;
                const zIndex = Math.round((zVal + 1) * 20);
                const imgSrc = store.logo || store.banner || "";

                return (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => {
                      if (movedRef.current) return;
                      setSelectedStore(store);
                    }}
                    style={{
                      left: `${50 + xPct}%`,
                      top: `${50 + yPct}%`,
                      transform: `translate(-50%, -50%) scale(${scale.toFixed(3)})`,
                      opacity: Number(opacity.toFixed(3)),
                      zIndex,
                    }}
                    className="group absolute flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border border-border/70 bg-background/95 shadow-md transition-shadow hover:border-primary hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-24 sm:w-24"
                    aria-label={`Preview ${store.storeName}`}
                    title={store.storeName}
                  >
                    {imgSrc ? (
                      <AppImage
                        src={imgSrc}
                        alt={store.storeName}
                        width={96}
                        height={96}
                        className="h-full w-full object-cover pointer-events-none"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1 p-2 text-center">
                        <Store className="h-6 w-6 text-primary" />
                        <span className="line-clamp-1 text-[10px] font-semibold text-foreground">
                          {store.storeName}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Exact CTA and supporting line */}
        <div className="mt-6 flex flex-col items-center gap-2.5">
          <Link
            href={ctaHref}
            className="group inline-flex items-center gap-2.5 rounded-full bg-primary py-2 pl-2.5 pr-5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-background/95 shadow-xs">
              {appIconSrc ? (
                <AppImage
                  src={appIconSrc}
                  alt={appName || "App icon"}
                  width={32}
                  height={32}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Store className="h-4 w-4 text-primary" />
              )}
            </span>
            <span>Get it Now</span>
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
          <p className="text-xs font-medium tracking-wide text-muted-foreground sm:text-sm">
            Swipe to Build your Shop Now
          </p>
        </div>
      </div>

      {/* Centered Store Preview Dialog */}
      <Dialog
        open={Boolean(selectedStore)}
        onOpenChange={(open) => !open && setSelectedStore(null)}
      >
        <DialogContent className="max-w-[calc(100vw-2rem)] rounded-3xl sm:max-w-sm">
          {selectedStore ? (
            <>
              <DialogHeader className="items-center text-center">
                <div className="mb-2 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-border/70 bg-muted shadow-sm">
                  {selectedStore.logo || selectedStore.banner ? (
                    <AppImage
                      src={selectedStore.logo || selectedStore.banner || ""}
                      alt={selectedStore.storeName}
                      width={80}
                      height={80}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Store className="h-8 w-8 text-primary" />
                  )}
                </div>
                <DialogTitle className="text-center text-lg font-bold">
                  {selectedStore.storeName}
                </DialogTitle>
                {selectedStore.tagline ? (
                  <DialogDescription className="line-clamp-3 text-center text-xs sm:text-sm">
                    {selectedStore.tagline}
                  </DialogDescription>
                ) : null}
              </DialogHeader>
              <DialogFooter className="mt-2 sm:justify-center">
                <Button asChild className="w-full rounded-full font-semibold">
                  <Link
                    href={`/vendors/${encodeURIComponent(selectedStore.slug)}`}
                    onClick={() => setSelectedStore(null)}
                  >
                    View full profile
                    <ArrowUpRight className="ml-1.5 h-4 w-4" />
                  </Link>
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  );
}
