"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type {
  HideableVendorTab,
  VendorTab,
} from "@/components/store/vendor-storefront-tabs";

const VENDOR_TABS = ["home", "products", "about", "shipping", "reviews"] as const;

interface VendorStorefrontTabsClientProps {
  initialTab: VendorTab;
  basePath: string;
  locale: string;
  showHome: boolean;
  landingTab: VendorTab;
  hidden?: readonly HideableVendorTab[];
  labels: Record<Exclude<VendorTab, "home">, string> & { home?: string };
  counts?: Partial<Record<VendorTab, number>>;
  homePanel?: ReactNode;
  productsPanel: ReactNode;
  aboutPanel: ReactNode;
  shippingPanel: ReactNode;
  reviewsPanel: ReactNode;
}

/**
 * Client-side glassy pill tab switcher for the Vendor Storefront (v3.4.1).
 * Switches between Home, Products, About, Shipping & returns, and Reviews
 * instantaneously with zero page reload, while syncing the URL bar cleanly.
 */
export function VendorStorefrontTabsClient({
  initialTab,
  basePath,
  locale,
  showHome,
  landingTab,
  hidden = [],
  labels,
  counts,
  homePanel,
  productsPanel,
  aboutPanel,
  shippingPanel,
  reviewsPanel,
}: VendorStorefrontTabsClientProps) {
  const [activeTab, setActiveTab] = useState<VendorTab>(initialTab);

  const tabs = VENDOR_TABS.filter(
    (tab) =>
      (tab !== "home" || showHome) &&
      !hidden.includes(tab as HideableVendorTab),
  );

  const handleSelectTab = (tab: VendorTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const nextUrl = tab === landingTab ? basePath : `${basePath}?tab=${tab}`;
      window.history.replaceState(window.history.state, "", nextUrl);
    }
  };

  return (
    <>
      <div className="container mx-auto px-4">
        <nav
          aria-label={labels.products}
          role="tablist"
          className="mt-6 flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-border/50 bg-background/65 p-1.5 shadow-xs backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-8 sm:justify-center"
        >
          {tabs.map((tab) => {
            const isActive = tab === activeTab;
            const count = counts?.[tab];
            const label =
              tab === "home" ? (labels.home ?? "Home") : labels[tab];

            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectTab(tab)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all active:scale-[0.96] sm:px-4 sm:text-sm",
                  isActive
                    ? "bg-foreground text-background shadow-sm"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                <span>{label}</span>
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
              </button>
            );
          })}
        </nav>

        {/* Contained panels */}
        {activeTab === "about" ? (
          <div role="tabpanel" className="mt-6 pb-6 sm:mt-8 sm:pb-8">
            {aboutPanel}
          </div>
        ) : null}

        {activeTab === "shipping" ? (
          <div role="tabpanel" className="mt-6 pb-6 sm:mt-8 sm:pb-8">
            {shippingPanel}
          </div>
        ) : null}

        {activeTab === "reviews" ? (
          <div role="tabpanel" className="mt-6 pb-6 sm:mt-8 sm:pb-8">
            {reviewsPanel}
          </div>
        ) : null}

        {activeTab === "products" ? (
          <div role="tabpanel" className="mt-6 pb-6 sm:mt-8 sm:pb-8">
            {productsPanel}
          </div>
        ) : null}
      </div>

      {/* Full-bleed Home sections panel */}
      {activeTab === "home" && homePanel ? (
        <div role="tabpanel" className="pb-6 sm:pb-8">
          {homePanel}
        </div>
      ) : null}
    </>
  );
}
