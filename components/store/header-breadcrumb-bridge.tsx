"use client";

import { useEffect, useSyncExternalStore } from "react";

export interface HeaderBreadcrumbItem {
  label: string;
  href?: string;
}

type Listener = () => void;

let currentTrail: HeaderBreadcrumbItem[] | null = null;
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): HeaderBreadcrumbItem[] | null {
  return currentTrail;
}

function getServerSnapshot(): HeaderBreadcrumbItem[] | null {
  return null;
}

export function setHeaderBreadcrumbTrail(trail: HeaderBreadcrumbItem[] | null) {
  currentTrail = trail;
  emit();
}

export function useHeaderBreadcrumb(): HeaderBreadcrumbItem[] | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Mounted inside StoreBreadcrumb so every storefront page automatically
 * hands its exact translated breadcrumb trail to the mobile floating header.
 */
export function HeaderBreadcrumbSync({
  trail,
}: {
  trail: HeaderBreadcrumbItem[];
}) {
  const serialized = JSON.stringify(trail);

  useEffect(() => {
    setHeaderBreadcrumbTrail(trail);
    return () => {
      setHeaderBreadcrumbTrail(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serialized]);

  return null;
}

/**
 * Clean fallback breadcrumb generator for sub-pages that do not mount
 * StoreBreadcrumb (e.g. /become-a-vendor, /accessibility, /cart, /products/foo).
 */
export function deriveFallbackBreadcrumbs(
  pathname: string | null | undefined,
  locale: string,
  homeLabel = "Home",
): HeaderBreadcrumbItem[] {
  const clean = (pathname || "/").split("?")[0]?.split("#")[0] ?? "/";
  const rawSegments = clean.split("/").filter(Boolean);

  // Strip leading locale segment if present
  const segments =
    rawSegments[0] && rawSegments[0].toLowerCase() === locale.toLowerCase()
      ? rawSegments.slice(1)
      : rawSegments;

  if (segments.length === 0) return [];

  const items: HeaderBreadcrumbItem[] = [{ label: homeLabel, href: `/${locale}` }];
  let acc = `/${locale}`;

  segments.forEach((seg, idx) => {
    acc += `/${seg}`;
    const decoded = (() => {
      try {
        return decodeURIComponent(seg);
      } catch {
        return seg;
      }
    })();
    const label = decoded
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

    items.push({
      label,
      href: idx < segments.length - 1 ? acc : undefined,
    });
  });

  return items;
}
