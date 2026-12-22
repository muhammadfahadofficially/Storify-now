import Link from "@/components/language/link";
import { cn } from "@/lib/utils";

const VENDOR_TABS = ["home", "products", "about", "shipping", "reviews"] as const;

export type VendorTab = (typeof VENDOR_TABS)[number];

export const HIDEABLE_VENDOR_TABS = ["about", "shipping"] as const;
export type HideableVendorTab = (typeof HIDEABLE_VENDOR_TABS)[number];

export function vendorLandingTab(
  hasHome: boolean,
  defaultTab: "home" | "products" = "home",
): VendorTab {
  return hasHome && defaultTab === "home" ? "home" : "products";
}

export function normalizeVendorTab(
  value: unknown,
  options: {
    hasHome?: boolean;
    hasProductQuery?: boolean;
    defaultTab?: "home" | "products";
    hidden?: readonly HideableVendorTab[];
  } = {},
): VendorTab {
  const hasHome = Boolean(options.hasHome);
  const hidden = options.hidden ?? [];
  if (
    VENDOR_TABS.includes(value as VendorTab) &&
    (value !== "home" || hasHome) &&
    !hidden.includes(value as HideableVendorTab)
  ) {
    return value as VendorTab;
  }
  return options.hasProductQuery
    ? "products"
    : vendorLandingTab(hasHome, options.defaultTab);
}

interface VendorStorefrontTabsProps {
  active: VendorTab;
  basePath: string;
  labels: Record<Exclude<VendorTab, "home">, string> & { home?: string };
  counts?: Partial<Record<VendorTab, number>>;
  locale: string;
  showHome?: boolean;
  landingTab?: VendorTab;
  hidden?: readonly HideableVendorTab[];
}

export function VendorStorefrontTabs({
  active,
  basePath,
  labels,
  counts,
  locale,
  showHome = false,
  landingTab: landingTabProp,
  hidden = [],
}: VendorStorefrontTabsProps) {
  const tabs = VENDOR_TABS.filter(
    (tab) =>
      (tab !== "home" || showHome) &&
      !hidden.includes(tab as HideableVendorTab),
  );
  const landingTab: VendorTab = landingTabProp ?? (showHome ? "home" : "products");

  return (
    <nav
      aria-label={labels.products}
      className="-mb-px flex gap-1.5 overflow-x-auto rounded-2xl border border-border/50 bg-background/65 p-1.5 backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {tabs.map((tab) => {
        const isActive = tab === active;
        const count = counts?.[tab];
        const href = tab === landingTab ? basePath : `${basePath}?tab=${tab}`;
        const label = tab === "home" ? (labels.home ?? "Home") : labels[tab];

        return (
          <Link
            key={tab}
            href={href}
            scroll={false}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-all sm:px-4",
              isActive
                ? "bg-foreground text-background shadow-sm"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            )}
          >
            {label}
            {typeof count === "number" && count > 0 ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-px text-[11px] font-semibold tabular-nums",
                  isActive
                    ? "bg-background/20 text-background"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {count.toLocaleString(locale)}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
