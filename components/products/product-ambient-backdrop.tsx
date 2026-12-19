"use client";

import { useEffect } from "react";
import { setHeaderAmbientColor } from "@/components/store/header-breadcrumb-bridge";
import { extractImageAmbientPalette } from "@/lib/theme/image-ambient-color";

interface ProductAmbientBackdropProps {
  /** Currently active/selected product image URL (updates live on swipe, thumb click, or variant change). */
  imageUrl?: string | null;
}

/**
 * Headless Product Page ambient color publisher (Storify v3.2.7).
 *
 * Extracts dominant/secondary/accent colors from the currently active product image
 * and publishes them to `GlobalAmbientBackdrop` so the entire page background smoothly
 * adopts the product photo's palette while keeping the header itself clean neutral glass.
 */
export function ProductAmbientBackdrop({ imageUrl }: ProductAmbientBackdropProps) {
  useEffect(() => {
    let cancelled = false;
    const url = imageUrl?.trim();
    if (!url) {
      setHeaderAmbientColor(null);
      return;
    }

    void extractImageAmbientPalette(url).then((next) => {
      if (cancelled || !next) return;
      setHeaderAmbientColor(next);
    });

    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  // Clear product ambient color cleanly when leaving the product page
  useEffect(() => {
    return () => {
      setHeaderAmbientColor(null);
    };
  }, []);

  return null;
}
