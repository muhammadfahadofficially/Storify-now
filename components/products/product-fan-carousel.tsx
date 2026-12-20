"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { motion, useReducedMotion, type PanInfo } from "motion/react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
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
  /** Admin-controllable auto-play interval in seconds (5–15s, default 10s). */
  autoPlaySeconds?: number;
  /** Pause auto-play while fullscreen blur viewer is open. */
  paused?: boolean;
  /** Rating & review count shown as a glassy Reviews pill on the front card. */
  rating?: number;
  reviewCount?: number;
  ratingColor?: string;
}

/**
 * 3D Fanned Card Stack Carousel for Product Pages (Storify v3.3.0).
 *
 * - Zero side clipping: responsive width & compact fan offsets keep all visible
 *   fanned cards cleanly inside the mobile viewport without cutting off.
 * - 10-second default Auto-Play (Admin-configurable 5–15s), pausing immediately
 *   on any screen touch and resuming cleanly after idle.
 * - Displays a sleek frosted-glass Reviews badge on the active photo (replacing
 *   the old Expand icon); tapping the photo opens the fullscreen blur viewer.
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
  autoPlaySeconds = 10,
  paused = false,
  rating,
  reviewCount,
  ratingColor,
}: ProductFanCarouselProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [isDragging, setIsDragging] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);
  const resumeTimerRef = useRef<number | null>(null);

  const count = media.length;
  const safeIndex = count > 0 ? ((selectedIndex % count) + count) % count : 0;

  const pauseOnInteraction = useCallback(() => {
    setTouchPaused(true);
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
    }
    const ms = Math.min(15000, Math.max(5000, Math.round(autoPlaySeconds * 1000)));
    resumeTimerRef.current = window.setTimeout(() => {
      setTouchPaused(false);
    }, ms);
  }, [autoPlaySeconds]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (count <= 1) return;
      onSelect(((next % count) + count) % count);
    },
    [count, onSelect],
  );

  // Auto-advance every 10s (Admin-configured 5–15s) when idle
  useEffect(() => {
    if (!autoPlay || paused || touchPaused || isDragging || count <= 1 || reducedMotion) {
      return;
    }
    const ms = Math.min(15000, Math.max(5000, Math.round(autoPlaySeconds * 1000)));
    const id = window.setInterval(() => {
      onSelect((safeIndex + 1) % count);
    }, ms);
    return () => window.clearInterval(id);
  }, [autoPlay, autoPlaySeconds, paused, touchPaused, isDragging, count, reducedMotion, safeIndex, onSelect]);

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    pauseOnInteraction();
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
      pauseOnInteraction();
      goTo(safeIndex + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      pauseOnInteraction();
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

  const showReviewsBadge = typeof rating === "number";

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={pauseOnInteraction}
      className="relative mx-auto flex w-full max-w-full flex-col items-center overflow-x-clip px-2 select-none focus-visible:outline-none"
    >
      {/* Balanced 3D Fanned Card Stage — cards stay cleanly inside mobile viewport with zero side clipping */}
      <div className="relative flex h-[346px] w-full items-center justify-center overflow-x-clip pb-3 sm:h-[416px] lg:h-[464px]">
        {media.map((item, index) => {
          const offset = getRelativeOffset(index);
          const absOffset = Math.abs(offset);
          const isFront = offset === 0;
          const isVisible = absOffset <= 2;

          if (!isVisible) return null;

          const kind = getMediaKind(item);
          // Tighter fan offsets so side cards never clip off the left/right edges on narrow phones
          const translateX =
            offset === 0
              ? "0%"
              : offset === 1
                ? "11%"
                : offset === -1
                  ? "-11%"
                  : offset > 1
                    ? "18%"
                    : "-18%";
          const translateY = absOffset === 0 ? 0 : absOffset === 1 ? 10 : 18;
          const rotateDeg =
            offset === 0
              ? 0
              : offset === 1
                ? 5.5
                : offset === -1
                  ? -5.5
                  : offset > 1
                    ? 9.5
                    : -9.5;
          const scale = absOffset === 0 ? 1 : absOffset === 1 ? 0.89 : 0.8;
          const opacity = absOffset === 0 ? 1 : absOffset === 1 ? 0.88 : 0.55;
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
                      stiffness: 280,
                      damping: 28,
                      mass: 0.85,
                    }
              }
              drag={isFront && count > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.32}
              onDragStart={() => {
                pauseOnInteraction();
                setIsDragging(true);
              }}
              onDragEnd={isFront ? handleDragEnd : undefined}
              whileDrag={
                reducedMotion ? undefined : { scale: 0.98, cursor: "grabbing" }
              }
              onClick={() => {
                if (isDragging) return;
                pauseOnInteraction();
                if (!isFront) {
                  goTo(index);
                } else {
                  onOpenFullscreen();
                }
              }}
              className={cn(
                "absolute h-[292px] w-[66%] max-w-[266px] overflow-visible rounded-[26px] border border-white/40 bg-background/85 shadow-[0_14px_34px_rgba(0,0,0,0.14)] backdrop-blur-md dark:border-white/15 dark:bg-card/85 dark:shadow-[0_0_24px_rgba(255,255,255,0.09)] sm:h-[360px] sm:max-w-[324px] lg:h-[408px] lg:max-w-[366px]",
                isFront
                  ? "cursor-grab touch-pan-y active:cursor-grabbing"
                  : "cursor-pointer hover:opacity-95",
              )}
            >
              <div className="relative h-full w-full overflow-hidden rounded-[26px]">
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
              </div>

              {/* Half-In / Half-Out Floating Rounded Reviews Pill on Bottom-Right with Gentle Up/Down Motion */}
              {isFront && showReviewsBadge ? (
                <motion.button
                  type="button"
                  aria-label="Open reviews"
                  animate={reducedMotion ? undefined : { y: [0, -4.5, 0] }}
                  transition={{
                    duration: 3.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    const el = document.getElementById("reviews");
                    if (el) {
                      el.scrollIntoView({ behavior: "smooth", block: "start" });
                    }
                  }}
                  style={{ backgroundColor: "rgb(var(--glass-surface-rgb) / 86%)" }}
                  className="absolute -bottom-4 right-3 z-30 inline-flex items-center gap-1.5 rounded-full border border-border/60 px-3 py-1.5 text-xs font-bold text-foreground shadow-[0_6px_20px_rgba(0,0,0,0.18)] backdrop-blur-xl transition-transform hover:scale-105 dark:border-white/20 dark:shadow-[0_6px_22px_rgba(0,0,0,0.5)]"
                >
                  <Star
                    className="h-3.5 w-3.5 shrink-0 fill-current text-amber-500"
                    style={
                      ratingColor
                        ? { color: ratingColor, fill: ratingColor }
                        : undefined
                    }
                  />
                  <span className="tabular-nums">{(rating ?? 0).toFixed(1)}</span>
                  <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                    ({reviewCount ?? 0})
                  </span>
                </motion.button>
              ) : null}
            </motion.div>
          );
        })}

        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => {
                pauseOnInteraction();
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
                pauseOnInteraction();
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
                  pauseOnInteraction();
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
