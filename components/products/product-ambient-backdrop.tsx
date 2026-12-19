"use client";

import { useEffect, useState, type CSSProperties } from "react";
import {
  setHeaderAmbientColor,
  useHeaderAmbientColor,
} from "@/components/store/header-breadcrumb-bridge";
import { extractImageAmbientPalette } from "@/lib/theme/image-ambient-color";

interface ProductAmbientBackdropProps {
  /** Currently active/selected product image URL (updates live on swipe, thumb click, or variant change). */
  imageUrl?: string | null;
}

/**
 * Classy adaptive ambient backdrop for Product Pages ONLY.
 *
 * - Extracts the dominant + secondary hues from the currently selected product image.
 * - Publishes the live palette to the Header bridge so the Product Page header adopts
 *   the product image's colors instead of the default site theme color.
 * - Renders a soft ~20% translucent blurred radial mesh behind the upper product page
 *   that smoothly morphs whenever the shopper switches to another product photo.
 */
export function ProductAmbientBackdrop({ imageUrl }: ProductAmbientBackdropProps) {
  const palette = useHeaderAmbientColor();
  const [ready, setReady] = useState(false);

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
      setReady(true);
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

  if (!palette) return null;

  const style = {
    "--product-ambient-primary": palette.primaryRgb,
    "--product-ambient-secondary": palette.secondaryRgb,
    "--product-ambient-accent": palette.accentRgb,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      style={style}
      className={`storify-product-ambient-aura pointer-events-none fixed inset-x-0 top-0 -z-10 h-[56vh] min-h-[360px] max-h-[600px] overflow-hidden transition-opacity duration-700 ${
        ready ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="absolute -left-[12%] -top-[18%] h-[360px] w-[72%] rounded-full blur-[72px] transition-colors duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          background: `radial-gradient(circle, rgb(${palette.primaryRgb} / 0.24) 0%, rgb(${palette.primaryRgb} / 0.08) 52%, transparent 78%)`,
        }}
      />
      <div
        className="absolute -right-[10%] top-[2%] h-[340px] w-[66%] rounded-full blur-[78px] transition-colors duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          background: `radial-gradient(circle, rgb(${palette.secondaryRgb} / 0.22) 0%, rgb(${palette.accentRgb} / 0.08) 55%, transparent 80%)`,
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-32"
        style={{
          background:
            "linear-gradient(to bottom, transparent 0%, var(--background) 100%)",
        }}
      />
    </div>
  );
}
