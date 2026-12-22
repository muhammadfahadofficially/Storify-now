import Link from "@/components/language/link";
import { getTranslations } from "next-intl/server";
import { ShieldCheck, ShoppingBag, Store } from "lucide-react";
import { AppImage } from "@/components/ui/app-image";
import { appConfig } from "@/config/app.config";
import type { CheckoutSettings } from "@/lib/checkout/checkout-config";

interface CheckoutChromeProps {
  locale: string;
  settings: CheckoutSettings;
  brand: {
    storeName: string;
    logoUrl: string;
    darkModeLogoUrl: string;
  };
  children: React.ReactNode;
}

/**
 * Dedicated, unpinned checkout header & trusted checkout footer.
 * Hides the main storefront header, footer, and floating bottom nav so the
 * mobile checkout experience stays clean, fast, and distraction-free.
 */
export async function CheckoutChrome({
  locale,
  brand,
  children,
}: CheckoutChromeProps) {
  const t = await getTranslations({ locale });
  const storeName = brand.storeName.trim() || appConfig.name;
  const logoUrl = brand.logoUrl.trim();
  const darkLogoUrl = brand.darkModeLogoUrl.trim();

  return (
    <>
      <style>{`[data-store-chrome]{display:none !important}`}</style>

      {/* Unpinned clean checkout header — sits naturally above the form */}
      <header className="w-full bg-transparent pt-5 pb-3">
        <div className="container mx-auto flex items-center justify-between gap-4 px-4">
          <div className="w-9 shrink-0" aria-hidden="true" />
          <Link
            href="/"
            className="flex min-w-0 items-center justify-center gap-2 transition-opacity hover:opacity-85"
            aria-label={storeName}
          >
            {logoUrl ? (
              <>
                <AppImage
                  src={logoUrl}
                  alt={storeName}
                  className={
                    darkLogoUrl
                      ? "h-8 w-auto max-w-[160px] object-contain dark:hidden"
                      : "h-8 w-auto max-w-[160px] object-contain"
                  }
                  width={150}
                  height={34}
                  priority
                />
                {darkLogoUrl ? (
                  <AppImage
                    src={darkLogoUrl}
                    alt={storeName}
                    className="hidden h-8 w-auto max-w-[160px] object-contain dark:block"
                    width={150}
                    height={34}
                    priority
                  />
                ) : null}
              </>
            ) : (
              <>
                <Store className="h-6 w-6 shrink-0 text-primary" />
                <span className="truncate text-lg font-bold tracking-tight">
                  {storeName}
                </span>
              </>
            )}
          </Link>

          <Link
            href="/cart"
            aria-label={t("checkout.editCart")}
            title={t("checkout.editCart")}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border/50 bg-background/60 text-muted-foreground backdrop-blur-sm transition-all hover:bg-accent hover:text-foreground active:scale-95"
          >
            <ShoppingBag className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      {/* Dedicated unpinned Trusted Checkout Footer with soft background logo watermark */}
      <footer className="relative mt-10 overflow-hidden border-t border-border/40 bg-transparent py-10">
        {logoUrl ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
          >
            <AppImage
              src={logoUrl}
              alt=""
              width={420}
              height={120}
              className={
                darkLogoUrl
                  ? "h-24 w-auto max-w-[75vw] object-contain opacity-[0.07] dark:hidden"
                  : "h-24 w-auto max-w-[75vw] object-contain opacity-[0.07]"
              }
            />
            {darkLogoUrl ? (
              <AppImage
                src={darkLogoUrl}
                alt=""
                width={420}
                height={120}
                className="hidden h-24 w-auto max-w-[75vw] object-contain opacity-[0.09] dark:block"
              />
            ) : null}
          </div>
        ) : null}

        <div className="container relative z-10 mx-auto flex flex-col items-center justify-center gap-2 px-4 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>100% protected checkout</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            © {new Date().getFullYear()} {storeName} · Secure Checkout
          </p>
        </div>
      </footer>
    </>
  );
}
