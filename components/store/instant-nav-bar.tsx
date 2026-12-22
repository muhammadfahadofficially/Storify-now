"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";

const START_EVENT = "storify:navigation-start";

/**
 * Zero-jank SPA smooth transfer bar + glassy skeleton overlay (Storify v3.4.3):
 * - Listens to real navigation events (`storify:navigation-start`) rather than
 *   hijacking every click, so tabs, popups, and buttons never misfire.
 * - Uses pure CSS GPU transitions (zero setInterval React re-renders while the
 *   browser is hydrating the incoming route).
 * - Shows a lightweight glassy skeleton only if a transition takes >260ms, so
 *   cached / fast transfers feel completely instantaneous.
 */
export function InstantNavBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const skeletonDelayRef = useRef<number | null>(null);
  const safetyRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (skeletonDelayRef.current !== null) {
      window.clearTimeout(skeletonDelayRef.current);
      skeletonDelayRef.current = null;
    }
    if (safetyRef.current !== null) {
      window.clearTimeout(safetyRef.current);
      safetyRef.current = null;
    }
  };

  useEffect(() => {
    clearTimers();
    setShowSkeleton(false);
    setActive(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    const startNav = () => {
      clearTimers();
      setActive(true);
      skeletonDelayRef.current = window.setTimeout(() => {
        setShowSkeleton(true);
      }, 260);
      safetyRef.current = window.setTimeout(() => {
        clearTimers();
        setShowSkeleton(false);
        setActive(false);
      }, 7500);
    };

    window.addEventListener(START_EVENT, startNav);
    return () => {
      window.removeEventListener(START_EVENT, startNav);
      clearTimers();
    };
  }, []);

  if (!active && !showSkeleton) return null;

  return (
    <>
      {showSkeleton && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[115] flex flex-col bg-background/50 backdrop-blur-[4px] transition-opacity duration-200"
        >
          <div className="container mx-auto flex-1 space-y-5 px-4 pt-24 pb-10">
            <Skeleton className="h-9 w-2/3 max-w-sm rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-3xl sm:h-56" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              <Skeleton className="aspect-[4/5] w-full rounded-3xl" />
              <Skeleton className="aspect-[4/5] w-full rounded-3xl" />
              <Skeleton className="hidden aspect-[4/5] w-full rounded-3xl sm:block" />
              <Skeleton className="hidden aspect-[4/5] w-full rounded-3xl lg:block" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
