"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import Link from "@/components/language/link";
import type { HeaderBreadcrumbItem } from "@/components/store/header-breadcrumb-bridge";
import { cn } from "@/lib/utils";

interface MobileHeaderBreadcrumbProps {
  items: HeaderBreadcrumbItem[];
  onBack: () => void;
  className?: string;
}

/**
 * Inline clickable Back + Breadcrumb trail for the mobile floating header.
 * Keeps the Website Logo fixed on the left while long page/product paths
 * glide smoothly horizontally instead of cutting off half-way.
 */
export function MobileHeaderBreadcrumb({
  items,
  onBack,
  className,
}: MobileHeaderBreadcrumbProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  const key = items.map((i) => `${i.label}:${i.href ?? ""}`).join("|");

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const measure = () => {
      const diff = Math.ceil(track.scrollWidth - viewport.clientWidth);
      setOverflowPx(diff > 4 ? diff + 12 : 0);
    };

    measure();

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(track);
    return () => ro.disconnect();
  }, [key]);

  const durationSec = Math.max(5.5, Math.min(18, 4 + overflowPx / 28));

  return (
    <div className={cn("flex min-w-0 flex-1 items-center gap-1.5", className)}>
      <button
        type="button"
        onClick={onBack}
        aria-label="Go back"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-colors hover:bg-foreground/10 active:scale-90"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <div
        ref={viewportRef}
        className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,black_0%,black_90%,transparent_100%)]"
      >
        <div
          ref={trackRef}
          style={
            overflowPx > 0
              ? ({
                  "--crumb-overflow": `${overflowPx}px`,
                  "--crumb-duration": `${durationSec.toFixed(1)}s`,
                } as CSSProperties)
              : undefined
          }
          className={cn(
            "inline-flex items-center gap-1 whitespace-nowrap text-[11px] leading-none",
            overflowPx > 0 && "storify-crumb-marquee pr-3",
          )}
        >
          {items.map((item, idx) => {
            const isLast = idx === items.length - 1;
            return (
              <Fragment key={`${item.label}-${idx}`}>
                {idx > 0 ? (
                  <ChevronRight
                    className="h-3 w-3 shrink-0 text-foreground/40"
                    aria-hidden="true"
                  />
                ) : null}
                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    className="font-medium text-foreground/65 transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="font-semibold text-foreground">
                    {item.label}
                  </span>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
