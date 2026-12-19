"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion, type PanInfo } from "motion/react";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  GalleryMediaFrame,
  getMediaKind,
  type GalleryMedia,
} from "@/components/products/product-gallery-media";

interface ProductFanCarouselProps {
  media: GalleryMedia[];
  productName: string;
  selectedIndex: number;
  onSelect: (index: number) => void;
  discountPercentage?: number;
  fitFor: (item: GalleryMedia) => "contain" | "cover";
  imagePadding?: number;
  onOpenFullscreen: () => void;
  /** Admin-controllable auto-play (default true). */
  autoPlay?: boolean;
  /** Admin-controllable auto-play interval in seconds (5–10s, default 6s). */
  autoPlaySeconds?: number;
  /** Pause auto-play while fullscreen blur viewer is open. */
  paused?: boolean;
}

/**
 * 3D Fanned Card Stack Carousel for Product Pages (Storify v3.2.9).
 *
 * - Strictly clipped (`overflow-x-clip`) so side fanned cards NEVER overflow
 *   the mobile viewport or trigger Chrome zoom-out/in glitches.
 * - Smooth responsive card sizing so large photos fit immediately without layout jump.
 * - Admin-controllable Auto-Play (5–10s) when idle, pausing immediately on user touch/drag.
 */
export function ProductFanCarousel({
  media,
  productName,
  selectedIndex,
  onSelect,
  discountPercentage = 0,
  fitFor,
  imagePadding = -1,
  onOpenFullscreen,
  autoPlay = true,
  autoPlaySeconds = 6,
  paused = false,
}: ProductFanCarouselProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [isDragging, setIsDragging] = useState(false);
  const pauseUntilRef = useRef<number>(0);

  const count = media.length;
  const safeIndex = count > 0 ? ((selectedIndex % count) + count) % count : 0;

  const pauseBriefly = useCallback((ms = 7000) => {
    pauseUntilRef.current = Date.now() + ms;
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (count <= 1) return;
      onSelect(((next % count) + count) % count);
    },
    [count, onSelect],
  );

  // Auto-advance every 5–10s (Admin-configured) when user isn't touching or viewing fullscreen
  useEffect(() => {
    if (!autoPlay || paused || isDragging || count <= 1 || reducedMotion) return;
    const ms = Math.min(10000, Math.max(5000, Math.round(autoPlaySeconds * 1000)));
    const id = window.setInterval(() => {
      if (Date.now() < pauseUntilRef.current) return;
      onSelect((safeIndex + 1) % count);
    }, ms);
    return () => window.clearInterval(id);
  }, [autoPlay, autoPlaySeconds, paused, isDragging, count, reducedMotion, safeIndex, onSelect]);

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    pauseBriefly();
    window.setTimeout(() => setIsDragging(false), 60);
    if (count <= 1) return;
    const offset = info.offset.x;
    const velocity = info.velocity.x;
    if (offset < -38 || velocity < -300) {
      goTo(safeIndex + 1);
    } else if (offset > 38 || velocity > 300) {
      goTo(safeIndex - 1);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      pauseBriefly();
      goTo(safeIndex + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      pauseBriefly();
      goTo(safeIndex - 1);
    }
  };

  if (count === 0) return null;

  const getRelativeOffset = (index: number): number => {
    if (count <= 1) return 0;
    let diff = index - safeIndex;
    const half = count / 2;
    if (diff > half) diff -= count;
    if (diff < -half) diff += count;
    return diff;
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={() => pauseBriefly()}
      className="relative mx-auto flex w-full max-w-full flex-col items-center overflow-x-clip select-none focus-visible:outline-none"
    >
      {/* Clipped Fanned 3D Card Stage — prevents any horizontal viewport overflow / Chrome zoom */}
      <div className="relative flex h-[340px] w-full items-center justify-center overflow-x-clip sm:h-[410px] lg:h-[460px]">
        {media.map((item, index) => {
          const offset = getRelativeOffset(index);
          const absOffset = Math.abs(offset);
          const isFront = offset === 0;
          const isVisible = absOffset <= 2;

          if (!isVisible) return null;

          const kind = getMediaKind(item);
          const translateX =
            offset === 0
              ? "0%"
              : offset === 1
                ? "15%"
                : offset === -1
                  ? "-15%"
                  : offset > 1
                    ? "24%"
                    : "-24%";
          const translateY = absOffset === 0 ? 0 : absOffset === 1 ? 12 : 22;
          const rotateDeg =
            offset === 0
              ? 0
              : offset === 1
                ? 6.5
                : offset === -1
                  ? -6.5
                  : offset > 1
                    ? 11.5
                    : -11.5;
          const scale = absOffset === 0 ? 1 : absOffset === 1 ? 0.89 : 0.8;
          const opacity = absOffset === 0 ? 1 : absOffset === 1 ? 0.86 : 0.5;
          const zIndex = 30 - absOffset * 10;

          return (
            <motion.div
              key={item.id}
              style={{ zIndex }}
              initial={false}
              animate={{
                x: translateX,
                y: translateY,
                rotate: rotateDeg,
                scale,
                opacity,
              }}
              transition={
                reducedMotion
                  ? { duration: 0.18 }
                  : {
                      type: "spring",
                      stiffness: 290,
                      damping: 27,
                      mass: 0.88,
                    }
              }
              drag={isFront && count > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.36}
              onDragStart={() => {
                pauseBriefly();
                setIsDragging(true);
              }}
              onDragEnd={isFront ? handleDragEnd : undefined}
              whileDrag={
                reducedMotion ? undefined : { scale: 0.98, cursor: "grabbing" }
              }
              onClick={() => {
                if (isDragging) return;
                pauseBriefly();
                if (!isFront) {
                  goTo(index);
                } else {
                  onOpenFullscreen();
                }
              }}
              className={cn(
                "absolute h-[304px] w-[72%] max-w-[300px] overflow-hidden rounded-[26px] border border-white/40 bg-background/85 shadow-[0_14px_38px_rgba(0,0,0,0.16)] backdrop-blur-md dark:border-white/15 dark:bg-card/85 dark:shadow-[0_0_26px_rgba(255,255,255,0.10)] sm:h-[368px] sm:max-w-[340px] lg:h-[416px] lg:max-w-[380px]",
                isFront
                  ? "cursor-grab touch-pan-y active:cursor-grabbing"
                  : "cursor-pointer hover:opacity-95",
              )}
            >
              <div className="relative h-full w-full">
                <GalleryMediaFrame
                  item={item}
                  kind={kind}
                  productName={productName}
                  priority={index === 0 || isFront}
                  fit={fitFor(item)}
                  padding={imagePadding >= 0 ? imagePadding : 10}
                  hoverZoom={false}
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[26px] ring-1 ring-inset ring-white/25 dark:ring-white/10"
                />

                {isFront && discountPercentage > 0 ? (
                  <Badge className="absolute left-3 top-3 rounded-full bg-store-sale px-2.5 py-1 text-xs font-semibold text-store-on-sale shadow-sm hover:bg-store-sale">
                    -{discountPercentage}%
                  </Badge>
                ) : null}

                {isFront ? (
                  <button
                    type="button"
                    aria-label="Zoom full screen"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenFullscreen();
                    }}
                    className="absolute bottom-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/35 bg-background/75 text-foreground shadow-sm backdrop-blur-md transition hover:scale-105 active:scale-90 dark:border-white/15 dark:bg-black/45"
                  >
                    <Expand className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </motion.div>
          );
        })}

        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => {
                pauseBriefly();
                goTo(safeIndex - 1);
              }}
              aria-label="Previous image"
              className="absolute left-2 z-40 hidden h-9 w-9 items-center justify-center rounded-full border border-border/50 bg-background/75 text-foreground shadow-md backdrop-blur-xl transition hover:scale-105 active:scale-90 sm:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                pauseBriefly();
                goTo(safeIndex + 1);
              }}
              aria-label="Next image"
              className="absolute right-2 z-40 hidden h-9 w-9 items-center justify-center rounded-full border border-border/50 bg-background/75 text-foreground shadow-md backdrop-blur-xl transition hover:scale-105 active:scale-90 sm:inline-flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-border/45 bg-background/65 px-3 py-1.5 backdrop-blur-xl dark:border-white/12 dark:bg-background/50">
          {count <= 8 ? (
            media.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  pauseBriefly();
                  goTo(idx);
                }}
                aria-label={`View image ${idx + 1}`}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300",
                  idx === safeIndex
                    ? "w-5 bg-foreground"
                    : "w-1.5 bg-foreground/25 hover:bg-foreground/45",
                )}
              />
            ))
          ) : (
            <span className="text-[11px] font-semibold tabular-nums text-foreground/80">
              {safeIndex + 1} / {count}
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
}
