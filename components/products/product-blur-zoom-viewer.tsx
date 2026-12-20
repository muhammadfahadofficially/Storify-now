"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  GalleryMediaFrame,
  getMediaKind,
  type GalleryMedia,
} from "@/components/products/product-gallery-media";

interface ProductBlurZoomViewerProps {
  open: boolean;
  onClose: () => void;
  media: GalleryMedia[];
  productName: string;
  selectedIndex: number;
  onSelect: (index: number) => void;
  /** Admin-controllable: auto-starts cinematic zoom-in/out after 10s idle. Default: true. */
  autoZoomEnabled?: boolean;
}

/**
 * Ergonomic Mobile-First Fullscreen Blur-Backdrop Image Viewer (Storify v3.3.4).
 *
 * - TOP: Clean read-only info only (image counter + product title + Auto Zoom status).
 * - BOTTOM: All interactive controls (Prev, Play/Pause Auto-Zoom, Zoom In/Out, Next, Close)
 *   placed within effortless one-thumb reach on mobile.
 */
export function ProductBlurZoomViewer({
  open,
  onClose,
  media,
  productName,
  selectedIndex,
  onSelect,
  autoZoomEnabled = true,
}: ProductBlurZoomViewerProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [manualZoom, setManualZoom] = useState(false);
  const [autoZoomActive, setAutoZoomActive] = useState(false);
  const idleTimerRef = useRef<number | null>(null);
  const stoppedAutoZoomRef = useRef(false);

  const count = media.length;
  const safeIndex = count > 0 ? ((selectedIndex % count) + count) % count : 0;
  const activeItem = media[safeIndex];

  const clearIdleTimer = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  }, []);

  const scheduleAutoZoom = useCallback(() => {
    clearIdleTimer();
    if (!open || !autoZoomEnabled || reducedMotion) return;
    idleTimerRef.current = window.setTimeout(() => {
      setManualZoom(false);
      setAutoZoomActive(true);
    }, 10000);
  }, [open, autoZoomEnabled, reducedMotion, clearIdleTimer]);

  useEffect(() => {
    if (!open) {
      clearIdleTimer();
      setManualZoom(false);
      setAutoZoomActive(false);
      return;
    }
    setManualZoom(false);
    setAutoZoomActive(false);
    scheduleAutoZoom();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && count > 1) onSelect((safeIndex + 1) % count);
      if (e.key === "ArrowLeft" && count > 1) onSelect((safeIndex - 1 + count) % count);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearIdleTimer();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, safeIndex, count, onClose, onSelect, clearIdleTimer, scheduleAutoZoom]);

  const handleStageTouch = () => {
    if (autoZoomActive) {
      stoppedAutoZoomRef.current = true;
      setAutoZoomActive(false);
      setManualZoom(false);
      scheduleAutoZoom();
      return;
    }
    scheduleAutoZoom();
  };

  const handleDragEnd = (
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    if (manualZoom || autoZoomActive || count <= 1) return;
    if (info.offset.x < -50 || info.velocity.x < -300) {
      onSelect((safeIndex + 1) % count);
    } else if (info.offset.x > 50 || info.velocity.x > 300) {
      onSelect((safeIndex - 1 + count) % count);
    }
  };

  const glassBtnClass =
    "inline-flex h-11 w-11 items-center justify-center rounded-full border border-border/60 bg-background/85 text-foreground shadow-[0_6px_20px_rgba(0,0,0,0.18)] backdrop-blur-xl transition hover:scale-105 active:scale-90 dark:border-white/20 dark:bg-zinc-900/80";

  return (
    <AnimatePresence>
      {open && activeItem ? (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={productName}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          onPointerDown={handleStageTouch}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden touch-none overscroll-none select-none bg-background/60 backdrop-blur-2xl dark:bg-black/72"
        >
          {/* TOP: Information Only (no buttons at top for effortless one-hand mobile use) */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-col items-center gap-1.5 px-4 pb-2 pt-[calc(0.9rem+env(safe-area-inset-top))]"
          >
            <div className="inline-flex max-w-[90vw] items-center gap-2 rounded-full border border-border/50 bg-background/80 px-3.5 py-1.5 text-xs font-bold text-foreground shadow-sm backdrop-blur-xl dark:border-white/15 dark:bg-zinc-900/80">
              <span className="shrink-0 tabular-nums">
                {safeIndex + 1} / {count}
              </span>
              <span className="h-3 w-px shrink-0 bg-foreground/20" aria-hidden="true" />
              <span className="truncate font-semibold text-foreground/85">
                {productName}
              </span>
              {autoZoomActive ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-emerald-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Auto
                </span>
              ) : null}
            </div>
          </div>

          {/* Fullscreen Zooming Media Stage */}
          <motion.div
            key={activeItem.id}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
            animate={
              autoZoomActive && !reducedMotion
                ? {
                    opacity: 1,
                    scale: [1, 1.55, 1.55, 1],
                    x: [0, -24, 24, 0],
                    y: [0, -14, 14, 0],
                  }
                : {
                    opacity: 1,
                    scale: manualZoom ? 1.85 : 1,
                    x: 0,
                    y: 0,
                  }
            }
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
            transition={
              autoZoomActive && !reducedMotion
                ? {
                    duration: 8.5,
                    ease: "easeInOut",
                    repeat: Infinity,
                  }
                : {
                    type: "spring",
                    stiffness: 280,
                    damping: 28,
                  }
            }
            drag={!manualZoom && !autoZoomActive && count > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            onDragEnd={handleDragEnd}
            onClick={() => {
              if (stoppedAutoZoomRef.current) {
                stoppedAutoZoomRef.current = false;
                return;
              }
              if (autoZoomActive) {
                setAutoZoomActive(false);
                setManualZoom(false);
                scheduleAutoZoom();
              } else {
                setManualZoom((prev) => !prev);
                scheduleAutoZoom();
              }
            }}
            className="relative flex h-[70vh] w-[92vw] max-w-3xl cursor-zoom-in touch-none items-center justify-center overflow-hidden rounded-3xl"
          >
            <GalleryMediaFrame
              item={activeItem}
              kind={getMediaKind(activeItem)}
              productName={productName}
              priority
              fit="contain"
              padding={8}
              hoverZoom={false}
            />
          </motion.div>

          {/* BOTTOM: All Thumb-Reachable Action Buttons + Pagination Dots */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2.5 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2"
          >
            {count > 1 ? (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border/50 bg-background/75 px-3 py-1.5 backdrop-blur-xl dark:border-white/15 dark:bg-zinc-900/75">
                {media.slice(0, 10).map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelect(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300",
                      idx === safeIndex
                        ? "w-6 bg-foreground"
                        : "w-1.5 bg-foreground/30 hover:bg-foreground/55",
                    )}
                  />
                ))}
              </div>
            ) : null}

            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/82 p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl dark:border-white/18 dark:bg-zinc-900/82">
              {count > 1 ? (
                <button
                  type="button"
                  onClick={() => onSelect((safeIndex - 1 + count) % count)}
                  aria-label="Previous image"
                  className={glassBtnClass}
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              ) : null}

              {autoZoomEnabled ? (
                <button
                  type="button"
                  onClick={() => {
                    clearIdleTimer();
                    setManualZoom(false);
                    setAutoZoomActive((prev) => !prev);
                  }}
                  aria-label={autoZoomActive ? "Pause auto zoom" : "Play auto zoom"}
                  className={cn(
                    glassBtnClass,
                    autoZoomActive && "border-emerald-500/60 text-emerald-500",
                  )}
                >
                  {autoZoomActive ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  clearIdleTimer();
                  setAutoZoomActive(false);
                  setManualZoom((prev) => !prev);
                }}
                aria-label={manualZoom ? "Zoom out" : "Zoom in"}
                className={glassBtnClass}
              >
                {manualZoom ? (
                  <ZoomOut className="h-4 w-4" />
                ) : (
                  <ZoomIn className="h-4 w-4" />
                )}
              </button>

              {count > 1 ? (
                <button
                  type="button"
                  onClick={() => onSelect((safeIndex + 1) % count)}
                  aria-label="Next image"
                  className={glassBtnClass}
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              ) : null}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close viewer"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition hover:opacity-90 active:scale-90"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
