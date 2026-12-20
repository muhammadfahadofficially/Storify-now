"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "motion/react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";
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
  /** Admin-controllable auto-play interval in seconds (10–15s, default 13s). */
  autoPlaySeconds?: number;
  /** Pause auto-play while fullscreen blur viewer is open. */
  paused?: boolean;
  /** Rating & review count shown as a half-in/half-out floating pill on the front card. */
  rating?: number;
  reviewCount?: number;
  ratingColor?: string;
}

/**
 * Hanging Cord ("Doori") Discount Tag with crisp typing-reveal effect on top-left of front card.
 */
function HangingDiscountTag({
  percent,
  active,
  reducedMotion,
  boundsRef,
}: {
  percent: number;
  active: boolean;
  reducedMotion: boolean;
  boundsRef: RefObject<HTMLDivElement | null>;
}) {
  const fullText = `-${percent}% OFF`;
  const [typedLen, setTypedLen] = useState(fullText.length);
  const [dragging, setDragging] = useState(false);

  const tagX = useMotionValue(0);
  const tagY = useMotionValue(0);
  const baseCordLen = 14;

  // Dynamic stretchy cord anchored strictly at the top edge of the carousel card
  const cordLength = useTransform([tagX, tagY], ([xVal, yVal]: number[]) => {
    const clampedY = Math.max(0, yVal);
    return Math.hypot(xVal, baseCordLen + clampedY);
  });
  const cordAngle = useTransform([tagX, tagY], ([xVal, yVal]: number[]) => {
    const clampedY = Math.max(0, yVal);
    return -(Math.atan2(xVal, baseCordLen + clampedY) * 180) / Math.PI;
  });

  useEffect(() => {
    if (reducedMotion || !active) {
      setTypedLen(fullText.length);
      return;
    }
    let idx = 0;
    let pauseTimeout: number | null = null;
    let stepInterval: number | null = null;

    const runCycle = () => {
      idx = 0;
      setTypedLen(0);
      stepInterval = window.setInterval(() => {
        idx += 1;
        setTypedLen(idx);
        if (idx >= fullText.length) {
          if (stepInterval !== null) window.clearInterval(stepInterval);
          pauseTimeout = window.setTimeout(runCycle, 4200);
        }
      }, 95);
    };

    runCycle();
    return () => {
      if (stepInterval !== null) window.clearInterval(stepInterval);
      if (pauseTimeout !== null) window.clearTimeout(pauseTimeout);
    };
  }, [fullText, active, reducedMotion]);

  const snapBack = useCallback(() => {
    setDragging(false);
    animate(tagX, 0, { type: "spring", stiffness: 520, damping: 24 });
    animate(tagY, 0, { type: "spring", stiffness: 520, damping: 24 });
  }, [tagX, tagY]);

  return (
    <div
      aria-label={fullText}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="pointer-events-none absolute left-3 top-0 z-30 flex flex-col items-center"
    >
      {/* Anchored top stretchy cord ("doori") — stretches longer as you pull, never moves upward */}
      <motion.span
        aria-hidden="true"
        style={{
          height: cordLength,
          rotate: cordAngle,
          transformOrigin: "top center",
        }}
        className="pointer-events-none absolute left-1/2 top-0 w-[2px] -translate-x-1/2 rounded-full bg-store-sale/85 shadow-xs"
      />

      {/* Draggable tag body (never goes above top, snaps straight back if pulled outside carousel) */}
      <motion.div
        drag={!reducedMotion}
        dragConstraints={{ left: -12, right: 180, top: 0, bottom: 180 }}
        dragElastic={0.18}
        dragMomentum={false}
        onDragStart={() => setDragging(true)}
        onDrag={(event) => {
          if (tagY.get() < 0) tagY.set(0);
          const rect = boundsRef.current?.getBoundingClientRect();
          if (rect) {
            const pt =
              "touches" in event && (event as TouchEvent).touches.length > 0
                ? (event as TouchEvent).touches[0]
                : (event as PointerEvent | MouseEvent);
            if (
              pt &&
              (pt.clientX < rect.left + 4 ||
                pt.clientX > rect.right - 4 ||
                pt.clientY < rect.top + 4 ||
                pt.clientY > rect.bottom - 4)
            ) {
              snapBack();
            }
          }
        }}
        onDragEnd={snapBack}
        animate={
          reducedMotion || !active || dragging
            ? undefined
            : { rotate: [-2, 2, -2] }
        }
        transition={{ duration: 4.2, repeat: Infinity, ease: "easeInOut" }}
        style={{
          x: tagX,
          y: tagY,
          marginTop: baseCordLen - 2,
          transformOrigin: "top center",
          willChange: "transform",
        }}
        className="pointer-events-auto relative flex cursor-grab touch-none select-none items-center justify-center rounded-xl rounded-tl-md bg-store-sale px-2.5 py-1 text-[11px] font-extrabold tracking-tight text-store-on-sale shadow-[0_6px_16px_rgba(0,0,0,0.22)] ring-1 ring-white/30 active:cursor-grabbing"
      >
        <span className="min-w-[54px] text-center whitespace-nowrap tabular-nums">
          {fullText.slice(0, Math.max(1, typedLen))}
        </span>
      </motion.div>
    </div>
  );
}

/**
 * 3D Fanned Card Stack Carousel for Product Pages (Storify v3.3.4).
 *
 * - Zero scroll lag / zero white compositor box: removed redundant backdrop-blur from fanned cards.
 * - Viewport-aware: pauses auto-play & micro-animations automatically when scrolled out of view.
 * - 13-second default Auto-Play (clamped 10–15s), pauses on touch and resumes cleanly.
 * - Top-Left: Hanging ("doori") discount tag with typing effect (`-19% OFF`).
 * - Bottom-Right (half-in / half-out): Floating rounded Rating pill with 5 animated stars,
 *   average rating, total reviewers count (or classy "New" placeholder), clicking jumps to `#reviews`.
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
  autoPlaySeconds = 13,
  paused = false,
  rating = 0,
  reviewCount = 0,
  ratingColor,
}: ProductFanCarouselProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);
  const resumeTimerRef = useRef<number | null>(null);
  const badgeDraggedRef = useRef(false);
  const [isDraggingRatingPill, setIsDraggingRatingPill] = useState(false);
  const [ratiosById, setRatiosById] = useState<Record<string, number>>({});
  const [transparentById, setTransparentById] = useState<Record<string, boolean>>({});

  const count = media.length;
  const safeIndex = count > 0 ? ((selectedIndex % count) + count) % count : 0;

  // Pause horizontal auto-play & badge animations automatically when scrolled out of viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const clampedMs = Math.min(
    15000,
    Math.max(10000, Math.round((autoPlaySeconds || 13) * 1000)),
  );

  const pauseOnInteraction = useCallback(() => {
    setTouchPaused(true);
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      setTouchPaused(false);
    }, clampedMs);
  }, [clampedMs]);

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

  // Auto-advance every 10–15s ONLY while visible in viewport and idle
  useEffect(() => {
    if (
      !autoPlay ||
      !inView ||
      paused ||
      touchPaused ||
      isDragging ||
      count <= 1 ||
      reducedMotion
    ) {
      return;
    }
    const id = window.setInterval(() => {
      onSelect((safeIndex + 1) % count);
    }, clampedMs);
    return () => window.clearInterval(id);
  }, [
    autoPlay,
    inView,
    clampedMs,
    paused,
    touchPaused,
    isDragging,
    count,
    reducedMotion,
    safeIndex,
    onSelect,
  ]);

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

  const safeRating = typeof rating === "number" && Number.isFinite(rating) ? rating : 0;
  const safeReviews = typeof reviewCount === "number" && Number.isFinite(reviewCount) ? reviewCount : 0;
  const hasRealRating = safeRating > 0 || safeReviews > 0;
  const filledStars = hasRealRating ? Math.round(safeRating) : 5;
  const frontItem = media[safeIndex];
  const frontRatio = frontItem ? ratiosById[frontItem.id] : undefined;
  const frontShape: "landscape" | "portrait" | "balanced" =
    typeof frontRatio === "number"
      ? frontRatio > 1.12
        ? "landscape"
        : frontRatio < 0.88
          ? "portrait"
          : "balanced"
      : "balanced";

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={pauseOnInteraction}
      className="relative mx-auto flex w-full max-w-full flex-col items-center overflow-x-clip px-2 select-none focus-visible:outline-none"
    >
      {/* Balanced 3D Fanned Card Stage — subtle adaptive height for wide vs tall products */}
      <div
        style={{ transform: "translate3d(0,0,0)" }}
        className={cn(
          "relative flex w-full items-start justify-center overflow-x-clip pt-1.5 transition-[height] duration-300 ease-out",
          frontShape === "landscape"
            ? "h-[284px] sm:h-[346px] lg:h-[390px]"
            : frontShape === "portrait"
              ? "h-[326px] sm:h-[398px] lg:h-[448px]"
              : "h-[318px] sm:h-[388px] lg:h-[436px]",
        )}
      >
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
          const opacity = absOffset === 0 ? 1 : absOffset === 1 ? 0.9 : 0.6;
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
                "absolute overflow-visible rounded-[26px] transition-[width,height,max-width,background-color,border-color,box-shadow] duration-300 ease-out",
                transparentById[item.id]
                  ? "border border-transparent bg-transparent shadow-none"
                  : "border border-border/50 bg-card shadow-[0_14px_34px_rgba(0,0,0,0.14)] dark:border-white/15 dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)]",
                (ratiosById[item.id] ?? frontRatio ?? 1) > 1.12
                  ? "h-[252px] w-[78%] max-w-[308px] sm:h-[312px] sm:max-w-[368px] lg:h-[354px] lg:max-w-[416px]"
                  : (ratiosById[item.id] ?? frontRatio ?? 1) < 0.88
                    ? "h-[296px] w-[61%] max-w-[244px] sm:h-[364px] sm:max-w-[290px] lg:h-[412px] lg:max-w-[328px]"
                    : "h-[288px] w-[68%] max-w-[272px] sm:h-[354px] sm:max-w-[324px] lg:h-[400px] lg:max-w-[366px]",
                isFront
                  ? "cursor-grab touch-pan-y active:cursor-grabbing"
                  : "cursor-pointer hover:opacity-95",
              )}
            >
              <div
                onLoadCapture={(event) => {
                  const target = event.target as HTMLImageElement | null;
                  if (
                    target &&
                    target.tagName === "IMG" &&
                    target.naturalWidth > 0 &&
                    target.naturalHeight > 0
                  ) {
                    const ratio = Math.round((target.naturalWidth / target.naturalHeight) * 100) / 100;
                    setRatiosById((prev) =>
                      prev[item.id] === ratio ? prev : { ...prev, [item.id]: ratio },
                    );
                    // Detect genuine alpha transparency on corners so transparent PNGs float cleanly
                    // while solid-background images always keep their crisp rounded card box.
                    try {
                      const canvas = document.createElement("canvas");
                      canvas.width = 16;
                      canvas.height = 16;
                      const ctx = canvas.getContext("2d", { willReadFrequently: true });
                      if (ctx) {
                        ctx.clearRect(0, 0, 16, 16);
                        ctx.drawImage(target, 0, 0, 16, 16);
                        const d = ctx.getImageData(0, 0, 16, 16).data;
                        const cornerAlphas = [
                          d[(0 * 16 + 0) * 4 + 3],
                          d[(0 * 16 + 15) * 4 + 3],
                          d[(15 * 16 + 0) * 4 + 3],
                          d[(15 * 16 + 15) * 4 + 3],
                        ];
                        const transparentCorners = cornerAlphas.filter((a) => a < 235).length;
                        const isTransparent = transparentCorners >= 3;
                        setTransparentById((prev) =>
                          prev[item.id] === isTransparent
                            ? prev
                            : { ...prev, [item.id]: isTransparent },
                        );
                      }
                    } catch {
                      // Cross-origin image without CORS alpha read: keep solid box safely
                    }
                  }
                }}
                className={cn(
                  "relative h-full w-full overflow-hidden rounded-[26px]",
                  transparentById[item.id] && "drop-shadow-[0_14px_24px_rgba(0,0,0,0.22)]",
                )}
              >
                <GalleryMediaFrame
                  item={item}
                  kind={kind}
                  productName={productName}
                  priority={index === 0 || isFront}
                  fit={fitFor(item)}
                  padding={imagePadding >= 0 ? imagePadding : 10}
                  hoverZoom={false}
                />

                {!transparentById[item.id] ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[26px] ring-1 ring-inset ring-white/25 dark:ring-white/10"
                  />
                ) : null}
              </div>

              {/* TOP-LEFT: Hanging ("Doori") Discount Tag with stretchy cord & boundary snap-back */}
              {isFront && discountPercentage > 0 ? (
                <HangingDiscountTag
                  percent={discountPercentage}
                  active={inView}
                  reducedMotion={reducedMotion}
                  boundsRef={containerRef}
                />
              ) : null}

              {/* BOTTOM-RIGHT (Half-In / Half-Out): Floating Rounded Rating Pill (smooth zero-flicker drag) */}
              {isFront ? (
                <motion.button
                  type="button"
                  aria-label="Open reviews"
                  drag={!reducedMotion}
                  dragSnapToOrigin
                  dragElastic={0.45}
                  dragMomentum={false}
                  dragTransition={{ bounceStiffness: 460, bounceDamping: 22 }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    badgeDraggedRef.current = false;
                  }}
                  onDragStart={() => {
                    badgeDraggedRef.current = true;
                    setIsDraggingRatingPill(true);
                  }}
                  onDragEnd={() => {
                    setIsDraggingRatingPill(false);
                    window.setTimeout(() => {
                      badgeDraggedRef.current = false;
                    }, 120);
                  }}
                  animate={
                    reducedMotion || !inView || isDraggingRatingPill
                      ? undefined
                      : { y: [0, -3, 0] }
                  }
                  transition={{
                    duration: 3.4,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (badgeDraggedRef.current) return;
                    window.dispatchEvent(
                      new CustomEvent("storify:select-product-tab", {
                        detail: { tab: "reviews" },
                      }),
                    );
                    window.setTimeout(() => {
                      const el = document.getElementById("reviews");
                      if (el) {
                        el.scrollIntoView({ behavior: "smooth", block: "start" });
                      }
                    }, 60);
                  }}
                  style={{ willChange: "transform", touchAction: "none" }}
                  className="absolute -bottom-4 right-2.5 z-30 inline-flex cursor-grab select-none items-center gap-1.5 rounded-full border border-border/60 bg-background/95 px-2.5 py-1.5 text-[11px] font-bold text-foreground shadow-[0_8px_22px_rgba(0,0,0,0.18)] active:cursor-grabbing dark:border-white/20 dark:bg-zinc-900/95 dark:shadow-[0_8px_24px_rgba(0,0,0,0.55)]"
                >
                  <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, starIdx) => {
                      const isFilled = hasRealRating && starIdx < filledStars;
                      return (
                        <motion.span
                          key={`fan-star-${starIdx}`}
                          animate={
                            reducedMotion || !inView
                              ? undefined
                              : {
                                  scale: [1, 1.18, 1],
                                  opacity: isFilled ? [0.88, 1, 0.88] : [0.45, 0.72, 0.45],
                                }
                          }
                          transition={{
                            duration: 2.4,
                            delay: starIdx * 0.18,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          className="inline-flex"
                        >
                          <Star
                            className={cn(
                              "h-3 w-3 shrink-0",
                              isFilled
                                ? "fill-amber-400 text-amber-500"
                                : hasRealRating
                                  ? "fill-muted-foreground/20 text-muted-foreground/40"
                                  : "fill-amber-400/20 text-amber-500/75",
                            )}
                            style={
                              isFilled && ratingColor
                                ? { color: ratingColor, fill: ratingColor }
                                : undefined
                            }
                          />
                        </motion.span>
                      );
                    })}
                  </span>

                  {hasRealRating ? (
                    <>
                      <span className="tabular-nums text-foreground">
                        {safeRating.toFixed(1)}
                      </span>
                      <span className="text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                        ({safeReviews})
                      </span>
                    </>
                  ) : (
                    <span className="text-[10.5px] font-semibold text-muted-foreground">
                      New · (0)
                    </span>
                  )}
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
              className="absolute left-2 top-1/2 z-40 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/50 bg-background/85 text-foreground shadow-md transition hover:scale-105 active:scale-90 sm:inline-flex"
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
              className="absolute right-2 top-1/2 z-40 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border/50 bg-background/85 text-foreground shadow-md transition hover:scale-105 active:scale-90 sm:inline-flex"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-border/45 bg-background/80 px-3 py-1 dark:border-white/12 dark:bg-zinc-900/80">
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
