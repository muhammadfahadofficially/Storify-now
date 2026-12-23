"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  type DemoCredential,
  type OAuthEnabled,
} from "@/components/auth/login-form";
import { type Locale } from "@/config/i18n.config";
import { cn } from "@/lib/utils";

interface AccountDrawerProps {
  locale: Locale;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  /** Server-resolved on the store layout, same flags the /login page gets. */
  oauthEnabled: OAuthEnabled;
  demoCredentials: DemoCredential[];
  emailVerificationRequired: boolean;
}

const AccountDrawerContent = dynamic(
  () =>
    import("@/components/layout/account-drawer-content").then(
      (module) => module.AccountDrawerContent,
    ),
  { ssr: false, loading: () => <AccountDrawerLoading /> },
);

function AccountDrawerLoading() {
  const t = useTranslations();
  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <SheetTitle className="min-w-0 flex-1 truncate text-base font-bold">
          {t("common.account")}
        </SheetTitle>
      </div>
      <div className="space-y-3 px-5 py-5" aria-busy="true">
        <Skeleton className="h-11 w-full rounded-full" />
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
    </div>
  );
}

/**
 * Guest account sheet: opens as a bottom sheet on mobile and a side sheet on desktop.
 * Presents a lightweight Login / Create account choice first before rendering the chosen form.
 */
export function AccountDrawer({
  locale,
  isOpen,
  setIsOpen,
  oauthEnabled,
  demoCredentials,
  emailVerificationRequired,
}: AccountDrawerProps) {
  const isMobile = useIsMobile();
  const close = () => setIsOpen(false);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        showCloseButton={false}
        className={cn(
          "gap-0 overflow-y-auto p-0",
          isMobile
            ? "max-h-[88dvh] rounded-t-3xl border-t bg-background/95 backdrop-blur-xl"
            : "w-[min(92vw,380px)]",
        )}
      >
        {isOpen ? (
          <AccountDrawerContent
            locale={locale}
            close={close}
            oauthEnabled={oauthEnabled}
            demoCredentials={demoCredentials}
            emailVerificationRequired={emailVerificationRequired}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
