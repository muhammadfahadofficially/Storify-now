"use client";

import { useEffect, useState } from "react";
import {
  BadgePercent,
  Gift,
  Headphones,
  RotateCcw,
  ShieldCheck,
  Truck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The icon vocabulary the benefit block's `icon` select offers. Fixed list on
 * purpose: stored data carries a name from this set, never a component or
 * arbitrary import path.
 */
export const SERVICE_BENEFIT_ICONS = [
  "truck",
  "shield",
  "returns",
  "support",
  "wallet",
  "discount",
  "gift",
] as const;

/** Icon name → component; exported so the About page's values strip draws from the same set. */
export const SERVICE_BENEFIT_ICON_COMPONENTS: Record<
  (typeof SERVICE_BENEFIT_ICONS)[number],
  LucideIcon
> = {
  truck: Truck,
  shield: ShieldCheck,
  returns: RotateCcw,
  support: Headphones,
  wallet: Wallet,
  discount: BadgePercent,
  gift: Gift,
};

const ICON_COLOR_STYLES: Record<
  (typeof SERVICE_BENEFIT_ICONS)[number],
  { bg: string; fg: string }
> = {
  truck: {
    bg: "bg-sky-500/15 ring-1 ring-sky-500/25",
    fg: "text-sky-600 dark:text-sky-400",
  },
  shield: {
    bg: "bg-emerald-500/15 ring-1 ring-emerald-500/25",
    fg: "text-emerald-600 dark:text-emerald-400",
  },
  returns: {
    bg: "bg-amber-500/15 ring-1 ring-amber-500/25",
    fg: "text-amber-600 dark:text-amber-400",
  },
  support: {
    bg: "bg-violet-500/15 ring-1 ring-violet-500/25",
    fg: "text-violet-600 dark:text-violet-400",
  },
  wallet: {
    bg: "bg-teal-500/15 ring-1 ring-teal-500/25",
    fg: "text-teal-600 dark:text-teal-400",
  },
  discount: {
    bg: "bg-rose-500/15 ring-1 ring-rose-500/25",
    fg: "text-rose-600 dark:text-rose-400",
  },
  gift: {
    bg: "bg-orange-500/15 ring-1 ring-orange-500/25",
    fg: "text-orange-600 dark:text-orange-400",
  },
};

export interface ServiceBenefitItem {
  id: string;
  icon: string;
  title: string;
  text: string;
}

/**
 * The perks strip (v3.4.1):
 * - Sleek glassy horizontal strip with rich colorful icons (never plain white).
 * - On mobile, cycles smoothly one-by-one horizontally with tap/dot controls.
 */
export function ServiceBenefits({ items }: { items: ServiceBenefitItem[] }) {
  const visible = items.filter((item) => item.title || item.text);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (visible.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % visible.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [visible.length]);

  if (visible.length === 0) return null;

  const activeItem = visible[activeIndex % visible.length] ?? visible[0];
  const activeKey = (activeItem.icon as (typeof SERVICE_BENEFIT_ICONS)[number]) || "truck";
  const ActiveIcon = SERVICE_BENEFIT_ICON_COMPONENTS[activeKey] ?? Truck;
  const activeColors = ICON_COLOR_STYLES[activeKey] ?? ICON_COLOR_STYLES.truck;

  return (
    <section className="py-5 lg:py-8">
      <div className="container mx-auto px-4">
        {/* Mobile: sleek horizontal one-by-one cycling glassy card */}
        <div className="sm:hidden">
          <div
            onClick={() => setActiveIndex((prev) => (prev + 1) % visible.length)}
            className="relative flex cursor-pointer items-center gap-3.5 overflow-hidden rounded-2xl border border-border/50 bg-card/75 px-4 py-3.5 shadow-sm backdrop-blur-md transition-all active:scale-[0.98]"
          >
            <div
              key={`icon-${activeItem.id}`}
              className={cn(
                "grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-all duration-300",
                activeColors.bg,
                activeColors.fg,
              )}
            >
              <ActiveIcon className="h-5 w-5" aria-hidden />
            </div>
            <div key={`copy-${activeItem.id}`} className="min-w-0 flex-1 animate-in fade-in slide-in-from-right-3 duration-300">
              {activeItem.title ? (
                <p className="truncate text-sm font-semibold text-foreground">
                  {activeItem.title}
                </p>
              ) : null}
              {activeItem.text ? (
                <p className="truncate text-xs text-muted-foreground">
                  {activeItem.text}
                </p>
              ) : null}
            </div>
            {visible.length > 1 && (
              <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
                {visible.map((it, idx) => (
                  <span
                    key={it.id}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300",
                      idx === activeIndex % visible.length
                        ? "w-4 bg-primary"
                        : "w-1.5 bg-muted-foreground/30",
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Tablet & Desktop: horizontal glassy strip with colorful real-feel icons */}
        <div className="hidden grid-cols-2 gap-3 rounded-2xl border border-border/50 bg-card/75 p-4 shadow-sm backdrop-blur-md sm:grid lg:grid-cols-4 lg:gap-4 lg:p-5">
          {visible.map((item) => {
            const key = (item.icon as (typeof SERVICE_BENEFIT_ICONS)[number]) || "truck";
            const Icon = SERVICE_BENEFIT_ICON_COMPONENTS[key] ?? Truck;
            const colors = ICON_COLOR_STYLES[key] ?? ICON_COLOR_STYLES.truck;
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors hover:bg-muted/40"
              >
                <div
                  className={cn(
                    "grid h-11 w-11 shrink-0 place-items-center rounded-xl",
                    colors.bg,
                    colors.fg,
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden />
                </div>
                <div className="min-w-0 space-y-0.5">
                  {item.title ? (
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                  ) : null}
                  {item.text ? (
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {item.text}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
