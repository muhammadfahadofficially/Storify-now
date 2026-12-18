"use client";

import { Loader2, ShoppingBag, Zap } from "lucide-react";
import { useProductPurchase } from "@/components/products/product-purchase";
import { cn } from "@/lib/utils";

/**
 * Pinned mobile bottom action bar for product detail pages (`/products/[slug]`).
 * Replaces the global StoreBottomNav TabBar on product pages so shoppers
 * always have one-tap access to Add to Cart and Buy Now (or Request a Quote).
 */
export function ProductMobileBottomBar() {
  const {
    quoteOnly,
    quoteButtonText,
    requestQuote,
    cartButtonText,
    buyButtonText,
    purchaseShut,
    isAddingToCart,
    handleAddToCart,
    handleBuyNow,
    awaitingVariantChoice,
    variantChoicePrompt,
    preorderFull,
    maxPurchasableQuantity,
  } = useProductPurchase();

  const outOfStock = !quoteOnly && !awaitingVariantChoice && maxPurchasableQuantity <= 0;

  return (
    <div
      data-store-chrome="product-action-bar"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-2 xl:hidden"
    >
      <div
        className={cn(
          "pointer-events-auto mx-auto flex max-w-lg items-center gap-2 rounded-full border border-border/70 p-1.5 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.28)] backdrop-blur-xl",
          "bg-background/88 dark:bg-card/88",
        )}
      >
        {quoteOnly ? (
          <button
            type="button"
            onClick={requestQuote}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.98]"
          >
            {quoteButtonText}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={purchaseShut}
              title={awaitingVariantChoice ? variantChoicePrompt : undefined}
              className={cn(
                "inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-border bg-secondary/90 px-3 text-xs font-semibold text-secondary-foreground transition-all active:scale-[0.98] sm:text-sm",
                "hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50",
              )}
            >
              {isAddingToCart ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {outOfStock || preorderFull ? "Out of stock" : cartButtonText}
              </span>
            </button>

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={purchaseShut}
              title={awaitingVariantChoice ? variantChoicePrompt : undefined}
              className={cn(
                "inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-sm transition-all active:scale-[0.98] sm:text-sm",
                "hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50",
              )}
            >
              <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{buyButtonText}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
