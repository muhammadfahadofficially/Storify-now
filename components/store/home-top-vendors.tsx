import { type Locale } from "@/config/i18n.config";
import { ClosingTiles } from "@/components/ui/closing-tiles-sphere";
import { sectionEmptyState } from "@/components/store/sections/section-empty-state";
import { fetchTopVendors } from "@/lib/storefront/section-data/top-vendors";
import type {
  TopVendorSource,
  TopVendorsDisplay,
} from "@/lib/storefront/sections/top-vendors";

/** Which stores the section shows: the part of its settings the read uses. */
interface TopVendorsQuery {
  source: TopVendorSource;
  /** Hand-picked Vendor ids in display order; read when source is "manual". */
  vendorIds: string[];
  limit: number;
  /** Leave out stores with no active products. */
  hideEmptyStores: boolean;
}

interface HomeTopVendorsProps {
  locale: Locale;
  title: string;
  subtitle: string;
  /** Empty means the translated "Go to Shop". */
  ctaLabel: string;
  /** Empty hides the link. */
  viewAllLabel: string;
  viewAllLink: string;
  query: TopVendorsQuery;
  display: TopVendorsDisplay;
  preview?: boolean;
}

export async function HomeTopVendors({
  locale,
  title,
  query,
  preview,
}: HomeTopVendorsProps) {
  const vendors = await fetchTopVendors(
    Math.max(query.limit, 18),
    query.source,
    query.vendorIds.join(","),
    query.hideEmptyStores,
  );

  if (vendors.length === 0) {
    return sectionEmptyState(
      { preview },
      {
        title: title || "Top Vendors",
        hint:
          query.source === "manual"
            ? "Pick approved stores for this section."
            : "No approved stores to show yet. Approved marketplace stores appear here automatically.",
      },
    );
  }

  return <ClosingTiles locale={locale} vendors={vendors} />;
}
