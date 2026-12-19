"use client";

import { useCallback, useState, type KeyboardEvent } from "react";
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
}

/**
 * 3D Fanned Card Stack Carousel for Product Pages (Storify v3.2.8).
 *
 * - Front card sits crisp and centered with rounded corners and soft depth shadow.
 * - Adjacent cards fan out naturally on the left and right with subtle rotation,
 *   scale, and vertical arc — swipe/drag the front card or tap any peeking card
 *   to fan smoothly with spring physics.
 * - Syncs directly with `selectedIndex` so variant switches and the full-screen
 *   adaptive glassy background stay 100% in lockstep.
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
}: ProductFanCarouselProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [isDragging, setIsDragging] = useState(false);

  const count = media.length;
  const safeIndex = count > 0 ? ((selectedIndex % count) + count) % count : 0;

  const goTo = useCallback(
    (next: number) => {
      if (count <= 1) return;
      onSelect(((next % count) + count) % count);
    },
    [count, onSelect],
  );

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    window.setTimeout(() => setIsDragging(false), 60);
    if (count <= 1) return;
    const offset = info.offset.x;
    const velocity = info.velocity.x;
    if (offset < -42 || velocity < -320) {
      goTo(safeIndex + 1);
    } else if (offset > 42 || velocity > 320) {
      goTo(safeIndex - 1);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(safeIndex + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(safeIndex - 1);
    }
  };

  if (count === 0) return null;

  // Compute shortest circular signed distance from active card (-2, -1, 0, +1, +2)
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
      className="relative mx-auto flex w-full max-w-xl flex-col items-center select-none focus-visible:outline-none lg:max-w-none"
    >
      {/* Fanned 3D Card Stage */}
      <div className="relative flex h-[360px] w-full items-center justify-center overflow-visible sm:h-[430px] lg:h-[480px]">
        {media.map((item, index) => {
          const offset = getRelativeOffset(index);
          const absOffset = Math.abs(offset);
          const isFront = offset === 0;
          const isVisible = absOffset <= 2;

          if (!isVisible) return null;

          const kind = getMediaKind(item);
          // Fan geometry: front = centered; ±1 = fanned left/right; ±2 = deeper peek
          const translateX =
            offset === 0
              ? "0%"
              : offset === 1
                ? "16%"
                : offset === -1
                  ? "-16%"
                  : offset > 1
                    ? "28%"
                    : "-28%";
          const translateY = absOffset === 0 ? 0 : absOffset === 1 ? 14 : 26;
          const rotateDeg =
            offset === 0
              ? 0
              : offset === 1
                ? 7
                : offset === -1
                  ? -7
                  : offset > 1
                    ? 13
                    : -13;
          const scale = absOffset === 0 ? 1 : absOffset === 1 ? 0.89 : 0.8;
          const opacity = absOffset === 0 ? 1 : absOffset === 1 ? 0.86 : 0.52;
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
                      damping: 26,
                      mass: 0.9,
                    }
              }
              drag={isFront && count > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.42}
              onDragStart={() => setIsDragging(true)}
              onDragEnd={isFront ? handleDragEnd : undefined}
              whileDrag={
                reducedMotion ? undefined : { scale: 0.98, cursor: "grabbing" }
              }
              onClick={() => {
                if (isDragging) return;
                if (!isFront) {
                  goTo(index);
                } else {
                  onOpenFullscreen();
                }
              }}
              className={cn(
                "absolute aspect-[4/4.6] h-[320px] max-w-[78%] overflow-hidden rounded-[26px] border border-white/35 bg-background/85 shadow-[0_18px_45px_rgba(15,23,42,0.18)] backdrop-blur-md dark:border-white/15 dark:bg-card/85 dark:shadow-[0_22px_50px_rgba(0,0,0,0.5)] sm:h-[385px] lg:h-[430px]",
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

                {/* Subtle glass specular edge */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[26px] ring-1 ring-inset ring-white/25 dark:ring-white/10"
                />

                {/* Discount pill on front card */}
                {isFront && discountPercentage > 0 ? (
                  <Badge className="absolute left-3.5 top-3.5 rounded-full bg-store-sale px-2.5 py-1 text-xs font-semibold text-store-on-sale shadow-sm hover:bg-store-sale">
                    -{discountPercentage}%
                  </Badge>
                ) : null}

                {/* Fullscreen expand cue on front card */}
                {isFront ? (
                  <button
                    type="button"
                    aria-label="View full screen"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenFullscreen();
                    }}
                    className="absolute bottom-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-background/70 text-foreground shadow-sm backdrop-blur-md transition hover:scale-105 active:scale-90 dark:border-white/15 dark:bg-black/45"
                  >
                    <Expand className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            </motion.div>
          );
        })}

        {/* Subtle desktop/tablet side navigation buttons */}
        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => goTo(safeIndex - 1)}
              aria-label="Previous image"
              className="absolute left-1 z-40 hidden h-9 w-9 items-center justify-center rounded-full border border-border/50 bg-background/75 text-foreground shadow-md backdrop-blur-xl transition hover:scale-105 active:scale-90 sm:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goTo(safeIndex + 1)}
              aria-label="Next image"
              className="absolute right-1 z-40 hidden h-9 w-9 items-center justify-center rounded-full border border-border/50 bg-background/75 text-foreground shadow-md backdrop-blur-xl transition hover:scale-105 active:scale-90 sm:inline-flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      {/* Minimal Glassy Indicator Dots / Counter */}
      {count > 1 ? (
        <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-border/45 bg-background/60 px-3 py-1.5 backdrop-blur-xl dark:border-white/10 dark:bg-background/45">
          {count <= 8 ? (
            media.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => goTo(idx)}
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
