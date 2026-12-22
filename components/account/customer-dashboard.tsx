"use client";

import { LOYALTY_CLASSES } from "@/lib/theme-colors/status";

import Link from "@/components/language/link";
import { useTranslations } from "next-intl";
import {
  Package,
  ShoppingBag,
  ChevronRight,
  Heart,
  Star,
  DollarSign,
  Bell,
  LogOut,
  MapPin,
  MessageSquare,
  Settings2,
  Shield,
  User,
  Wallet,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AppImage } from "@/components/ui/app-image";
import { signOutAndReload } from "@/lib/auth/auth-client";
import { useCurrency } from "@/providers/currency-provider";
import { useAppSettings } from "@/providers/app-settings-provider";
import { useFallbackTranslator } from "@/hooks/use-fallback-translator";
import { formatCurrency } from "@/lib/intl/money";
import { resolveCurrency } from "@/lib/intl/currencies";
import { cn } from "@/lib/utils";
import type { LoyaltyTier } from "@/types";
import type { PendingReview } from "@/lib/catalog/review-eligibility";
import {
  EMPTY_ATTENTION,
  type OverviewAttention,
  type OverviewOrder,
} from "@/lib/customers/overview-attention";
import { AttentionCard } from "./overview-attention";
import { OrderRow } from "./order-row";

interface CustomerDashboardProps {
  locale: string;
  user: {
    name: string;
    email: string;
    image?: string;
  };
  stats: {
    totalOrders: number;
    wishlistCount: number;
    totalSpent?: number;
    loyaltyPoints?: number;
    pendingLoyaltyPoints?: number;
    loyaltyTier?: LoyaltyTier;
    memberSince?: string;
    notificationsCount?: number;
    inboxUnreadCount?: number;
  };
  storeCredit?: Array<{ currency: string; balance: number }>;
  attention?: OverviewAttention;
  recentOrders: OverviewOrder[];
  pendingReviews?: PendingReview[];
}

const tierColors: Record<LoyaltyTier, string> = LOYALTY_CLASSES;

interface StatCard {
  key: string;
  icon: LucideIcon;
  value: string;
  label: string;
  href?: string;
  toneClass: string;
}

const statCardClassName =
  "flex items-center gap-3 rounded-2xl border border-border/60 bg-background/70 p-3 shadow-xs backdrop-blur-md xl:gap-4 xl:p-5";

export function CustomerDashboard({
  locale,
  user,
  stats,
  storeCredit = [],
  attention = EMPTY_ATTENTION,
  recentOrders,
  pendingReviews = [],
}: CustomerDashboardProps) {
  const t = useTranslations();
  const tf = useFallbackTranslator(t);
  const { currency, formatPrice } = useCurrency();
  const { loyaltyEnabled } = useAppSettings();

  const fullName = user.name?.trim() || user.email.split("@")[0] || "Shopper";
  const firstName = fullName.split(/\s+/)[0] || fullName;
  const usernameHandle = `@${(user.email.split("@")[0] || firstName)
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")}`;
  const initials = fullName
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const hasAttentionOrder = Boolean(
    attention.addressHold || attention.payment || attention.inFlight,
  );

  const handleLogout = async () => {
    await signOutAndReload(locale);
  };

  const storeCurrency = String(currency?.code ?? "").toUpperCase();
  const heldCredit =
    storeCredit.find(
      (entry) =>
        entry.balance > 0 && entry.currency.toUpperCase() === storeCurrency,
    ) ?? storeCredit.find((entry) => entry.balance > 0);
  const creditValue = heldCredit
    ? heldCredit.currency.toUpperCase() === storeCurrency
      ? formatPrice(heldCredit.balance)
      : formatCurrency(
          heldCredit.balance,
          heldCredit.currency,
          resolveCurrency(heldCredit.currency).locale,
        )
    : formatPrice(0);

  // Mobile clean navigation groups — dedicated separate sub-pages instead of dumping everything into one long page
  const primaryMobileLinks = [
    {
      href: "/account/orders",
      icon: ShoppingBag,
      label: t("account.orders"),
      meta: stats.totalOrders > 0 ? String(stats.totalOrders) : undefined,
      toneClass: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
    },
    {
      href: "/account/store-credit",
      icon: Wallet,
      label: tf("account.storeCredit", "Payments & Credit"),
      meta: creditValue,
      toneClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    },
    {
      href: "/account/affiliate",
      icon: Users,
      label: tf("account.affiliate", "Affiliate"),
      toneClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    },
    {
      href: "/account/wishlist",
      icon: Heart,
      label: t("account.wishlistItems"),
      meta: stats.wishlistCount > 0 ? String(stats.wishlistCount) : undefined,
      toneClass: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
    },
  ];

  const activityLinks = [
    {
      href: "/account/inbox",
      icon: MessageSquare,
      label: t.has("account.inbox.title") ? t("account.inbox.title") : "Inbox",
      count: stats.inboxUnreadCount ?? 0,
      toneClass: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
    },
    {
      href: "/account/notifications",
      icon: Bell,
      label: t("common.notifications"),
      count: stats.notificationsCount ?? 0,
      toneClass: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
    },
  ];

  const settingsMenuLinks = [
    {
      href: "/account/profile",
      icon: User,
      label: t("account.profile"),
      toneClass: "bg-blue-500/12 text-blue-600 dark:text-blue-400",
    },
    {
      href: "/account/addresses",
      icon: MapPin,
      label: t("account.addresses"),
      toneClass: "bg-teal-500/12 text-teal-600 dark:text-teal-400",
    },
    {
      href: "/account/security",
      icon: Shield,
      label: t("account.security"),
      toneClass: "bg-orange-500/12 text-orange-600 dark:text-orange-400",
    },
    {
      href: "/account/preferences",
      icon: Settings2,
      label: t("customerProfile.preferences"),
      toneClass: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
    },
  ];

  const activityLabel = t.has("common.activity")
    ? t("common.activity")
    : "Activity";

  const statCards: StatCard[] = [
    {
      key: "orders",
      icon: ShoppingBag,
      value: String(stats.totalOrders),
      label: t("account.totalOrders"),
      href: "/account/orders",
      toneClass: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
    },
    {
      key: "spent",
      icon: DollarSign,
      value: formatPrice(stats.totalSpent ?? 0),
      label: t("customerProfile.totalSpent"),
      toneClass: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    },
    {
      key: "wishlist",
      icon: Heart,
      value: String(stats.wishlistCount),
      label: t("account.wishlistItems"),
      href: "/account/wishlist",
      toneClass: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
    },
    {
      key: "credit",
      icon: Wallet,
      value: creditValue,
      label: tf("account.storeCredit", "Store credit"),
      href: "/account/store-credit",
      toneClass: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      {/* Mobile Clean Overview Header: "Hey [Name]" with DP, full name, @username, and email */}
      <div className="rounded-3xl border border-border/60 bg-background/70 p-5 shadow-xs backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-4">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary/20 bg-primary/10 text-lg font-bold text-primary shadow-sm">
            {user.image ? (
              <AppImage
                src={user.image}
                alt={fullName}
                width={64}
                height={64}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initials || "U"}</span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold tracking-tight text-foreground">
              Hey {firstName}
            </h1>
            <p className="truncate text-sm font-medium text-foreground/85">
              {fullName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {usernameHandle} · {user.email}
            </p>
          </div>
        </div>

        {loyaltyEnabled && stats.loyaltyTier ? (
          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-border/50 pt-3">
            <Badge variant="outline" className={tierColors[stats.loyaltyTier]}>
              <Star className="mr-1 h-3 w-3" />
              {t(`customerProfile.${stats.loyaltyTier}`)}
            </Badge>
            {typeof stats.loyaltyPoints === "number" ? (
              <Link
                href="/account/points"
                className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {stats.loyaltyPoints.toLocaleString(locale)}{" "}
                {t("customerProfile.loyaltyPoints")}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Desktop Page Header */}
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-4">
          <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-primary/20 bg-primary/10 text-base font-bold text-primary">
            {user.image ? (
              <AppImage
                src={user.image}
                alt={fullName}
                width={56}
                height={56}
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initials || "U"}</span>
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">
              Hey {firstName}
            </h1>
            <p className="text-sm text-muted-foreground">
              {fullName} · {usernameHandle} · {user.email}
            </p>
          </div>
        </div>
        {loyaltyEnabled && stats.loyaltyTier && (
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={tierColors[stats.loyaltyTier]}>
              <Star className="mr-1 h-3 w-3" />
              {t(`customerProfile.${stats.loyaltyTier}`)}
            </Badge>
            {typeof stats.loyaltyPoints === "number" && (
              <Link
                href="/account/points"
                className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {stats.loyaltyPoints.toLocaleString(locale)}{" "}
                {t("customerProfile.loyaltyPoints")}
              </Link>
            )}
            {Boolean(stats.pendingLoyaltyPoints) && (
              <span className="text-sm text-muted-foreground">
                (
                {t("customerProfile.pendingPoints", {
                  points: stats.pendingLoyaltyPoints!.toLocaleString(locale),
                })}
                )
              </span>
            )}
          </div>
        )}
      </div>

      {/* Mobile Clean Navigation Cards — separate pages, zero long-page clutter */}
      <div className="space-y-5 lg:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          {primaryMobileLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between gap-3 rounded-2xl border border-border/60 bg-background/70 p-3.5 shadow-xs backdrop-blur-md transition-all hover:bg-muted/40 active:scale-[0.98]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-xl",
                      item.toneClass,
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {item.label}
                  </p>
                  {item.meta ? (
                    <p className="mt-0.5 truncate text-xs font-medium text-muted-foreground">
                      {item.meta}
                    </p>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>

        <div>
          <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {activityLabel}
          </p>
          <div className="divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/60 bg-background/70 backdrop-blur-md">
            {activityLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex min-h-12 items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/50 active:bg-muted/60"
                >
                  <span className={cn("rounded-xl p-2", link.toneClass)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                    {link.label}
                  </span>
                  {link.count > 0 && (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold tabular-nums text-primary">
                      {link.count > 99 ? "99+" : link.count}
                    </span>
                  )}
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {t("common.settings")}
          </p>
          <div className="divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/60 bg-background/70 backdrop-blur-md">
            {settingsMenuLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex min-h-12 items-center gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/50 active:bg-muted/60"
                >
                  <span className={cn("rounded-xl p-2", link.toneClass)}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                    {link.label}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border/60 bg-background/70 backdrop-blur-md">
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-12 w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-muted/50 active:scale-[0.99]"
          >
            <span className="rounded-xl bg-destructive/10 p-2 text-destructive">
              <LogOut className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-destructive">
              {t("auth.signOut")}
            </span>
          </button>
        </div>
      </div>

      {/* Desktop Rich Overview (Attention, Stat Cards, Recent Orders) */}
      <div className="hidden space-y-6 lg:block">
        <AttentionCard
          locale={locale}
          attention={attention}
          pendingReviews={pendingReviews}
        />

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            const inner = (
              <>
                <div
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl xl:size-11",
                    card.toneClass,
                  )}
                >
                  <Icon className="size-4 xl:size-5" aria-hidden />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="break-words text-lg font-bold leading-6 tabular-nums xl:text-2xl xl:leading-8">
                    {card.value}
                  </p>
                  <p className="break-words text-xs text-muted-foreground xl:text-[13px]">
                    {card.label}
                  </p>
                </div>
              </>
            );
            return card.href ? (
              <Link
                key={card.key}
                href={card.href}
                className={cn(
                  statCardClassName,
                  "transition-colors hover:bg-muted/50 active:bg-muted/50",
                )}
              >
                {inner}
              </Link>
            ) : (
              <div key={card.key} className={statCardClassName}>
                {inner}
              </div>
            );
          })}
        </div>

        {recentOrders.length > 0 || !hasAttentionOrder ? (
          <section aria-labelledby="recent-orders-title">
            <div className="mb-2 flex items-center justify-between sm:mb-3">
              <h2 id="recent-orders-title" className="text-base font-semibold">
                {t("account.recentOrders")}
              </h2>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/account/orders">
                  {t("common.viewAll")}
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>
            {recentOrders.length === 0 ? (
              <div className="rounded-2xl border border-border/60 bg-background/70 py-8 text-center text-muted-foreground shadow-xs backdrop-blur-md">
                <Package className="mx-auto mb-3 h-12 w-12 opacity-50" />
                <p>{t("account.noOrders")}</p>
                <Button variant="outline" className="mt-4" asChild>
                  <Link href="/products">{t("account.startShopping")}</Link>
                </Button>
              </div>
            ) : (
              <div className="divide-y overflow-hidden rounded-2xl border border-border/60 bg-background/70 shadow-xs backdrop-blur-md">
                {recentOrders.map((order) => (
                  <OrderRow
                    key={order._id}
                    locale={locale}
                    showYear
                    order={{
                      id: order._id,
                      orderNumber: order.orderNumber,
                      status: order.status,
                      total: order.totalAmount,
                      createdAt: order.createdAt,
                      product: order.product,
                      moreItems: order.moreItems,
                      itemCount: order.moreItems + 1,
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}
