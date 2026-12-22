import { BadgeCheck, MapPin, Star, Store, Truck } from "lucide-react";
import { AppImage } from "@/components/ui/app-image";
import { cn } from "@/lib/utils";
import type { StorefrontVendor } from "@/lib/storefront/storefront-vendors";

interface VendorStorefrontHeaderLabels {
  /** e.g. "(312 reviews)". Empty when the store has no approved reviews. */
  reviews: string;
  /** e.g. "1.2k sold". Rendered only when units have been delivered. */
  sold: string;
  /** e.g. "1.2k followers". Empty when the store has no followers yet. */
  followers?: string;
  /** e.g. "Ships in 1–2 days". Empty when the vendor set no processing window. */
  ships: string;
  pickupAvailable: string;
  /** Shown only when `vendor.verified` — the admin-awarded badge. */
  verified: string;
  /** Accessible name for the collapsed share control (moved to Header Box 3). */
  share: string;
}

interface VendorStorefrontHeaderProps {
  vendor: StorefrontVendor;
  /** City + country. Absent when the vendor keeps their location private. */
  location?: string;
  labels: VendorStorefrontHeaderLabels;
  /** Follow control; rendered centered below store details. */
  followAction?: React.ReactNode;
  /** Direct store contact control, such as live chat. */
  contactAction?: React.ReactNode;
  /** The vendor's banner height (page settings); "standard" as it shipped. */
  bannerSize?: "compact" | "standard" | "tall";
}

const BANNER_FRAME: Record<NonNullable<VendorStorefrontHeaderProps["bannerSize"]>, string> = {
  compact: "aspect-[1360/240] max-h-28 lg:max-h-32",
  standard: "aspect-[1360/314] max-h-40 lg:max-h-48",
  tall: "aspect-[1360/420] max-h-56 lg:max-h-72",
};

function bannerHue(storeName: string): number {
  let hash = 0;
  for (let i = 0; i < storeName.length; i += 1) {
    hash = (hash * 31 + storeName.charCodeAt(i)) % 360;
  }
  return hash;
}

export function formatVendorCount(value: number, locale: string): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return value.toLocaleString(locale);
}

function FactPill({
  icon: Icon,
  children,
  tone = "muted",
}: {
  icon: typeof MapPin;
  children: React.ReactNode;
  tone?: "muted" | "success";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium backdrop-blur-sm",
        tone === "success"
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border-border/50 bg-background/60 text-muted-foreground",
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </span>
  );
}

/**
 * Centered Store Identity block for the vendor storefront (v3.4.1):
 * - Centered circular store DP overlapping the banner.
 * - Glassy Follow button cleanly centered below the store summary.
 * - Share button removed here (now lives in Header Box 3 on vendor pages).
 */
export function VendorStorefrontHeader({
  vendor,
  location,
  labels,
  followAction,
  contactAction,
  bannerSize = "standard",
}: VendorStorefrontHeaderProps) {
  const hue = bannerHue(vendor.storeName);
  const initial = vendor.storeName.trim().slice(0, 1).toUpperCase() || "?";

  return (
    <section>
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-2xl bg-muted",
          BANNER_FRAME[bannerSize] ?? BANNER_FRAME.standard,
        )}
      >
        {vendor.banner ? (
          <AppImage
            src={vendor.banner}
            alt=""
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
        ) : (
          <div
            aria-hidden="true"
            className="h-full w-full"
            style={{
              backgroundImage: `linear-gradient(120deg, hsl(${hue} 42% 88%), hsl(${
                (hue + 40) % 360
              } 38% 76%))`,
            }}
          />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-background/75 to-transparent"
        />
      </div>

      {/* Centered profile photo, store identity, and glassy Follow action */}
      <div className="flex flex-col items-center text-center">
        <div className="relative z-10 -mt-12 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-background bg-muted shadow-lg ring-1 ring-border/40 sm:-mt-14 sm:h-28 sm:w-28">
          {vendor.logo ? (
            <AppImage
              src={vendor.logo}
              alt={vendor.storeName}
              width={112}
              height={112}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-foreground text-3xl font-bold text-background">
              {initial}
            </div>
          )}
        </div>

        <div className="mt-3 max-w-2xl px-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {vendor.storeName}
          </h1>
          {vendor.description ? (
            <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground sm:text-base">
              {vendor.description}
            </p>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[13px] text-muted-foreground">
            {vendor.rating > 0 ? (
              <span className="inline-flex items-center gap-1.5">
                <Star
                  className="h-3.5 w-3.5 fill-current text-(--store-rating,#a86500)"
                  aria-hidden="true"
                />
                <strong className="font-semibold text-foreground">
                  {vendor.rating.toFixed(1)}
                </strong>
                {labels.reviews ? <span>{labels.reviews}</span> : null}
              </span>
            ) : null}

            {vendor.rating > 0 && vendor.unitsSold > 0 ? (
              <span aria-hidden="true">·</span>
            ) : null}

            {vendor.unitsSold > 0 ? <span>{labels.sold}</span> : null}

            {labels.followers && (vendor.rating > 0 || vendor.unitsSold > 0) ? (
              <span aria-hidden="true">·</span>
            ) : null}

            {labels.followers ? <span>{labels.followers}</span> : null}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {location ? <FactPill icon={MapPin}>{location}</FactPill> : null}

            {labels.ships ? (
              <FactPill icon={Truck}>{labels.ships}</FactPill>
            ) : null}

            {vendor.pickup ? (
              <FactPill icon={Store}>{labels.pickupAvailable}</FactPill>
            ) : null}

            {vendor.verified ? (
              <FactPill icon={BadgeCheck} tone="success">
                {labels.verified}
              </FactPill>
            ) : null}
          </div>

          {/* Centered Follow & Contact controls (Share lives in Header Box 3) */}
          {(followAction || contactAction) ? (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {followAction}
              {contactAction}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
