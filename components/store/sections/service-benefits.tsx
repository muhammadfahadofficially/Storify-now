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
import { ServiceBenefitsClient } from "@/components/store/sections/service-benefits-client";

/**
 * The icon vocabulary the benefit block's `icon` select offers. Fixed list on
 * purpose: stored data carries a name from this set, never a component or
 * arbitrary import path.
 *
 * Kept in this Server-Component-safe module so section definitions and server
 * pages can read `SERVICE_BENEFIT_ICONS` and `SERVICE_BENEFIT_ICON_COMPONENTS`
 * directly without hitting Next.js client-reference proxy boundaries.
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

export type ServiceBenefitIconName = (typeof SERVICE_BENEFIT_ICONS)[number];

/** Icon name → component; exported so the About page's values strip draws from the same set. */
export const SERVICE_BENEFIT_ICON_COMPONENTS: Record<
  ServiceBenefitIconName,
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

export interface ServiceBenefitItem {
  id: string;
  icon: string;
  title: string;
  text: string;
}

export function ServiceBenefits({ items }: { items: ServiceBenefitItem[] }) {
  return <ServiceBenefitsClient items={items} />;
}
