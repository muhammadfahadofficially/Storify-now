"use client";

export interface AmbientColorPalette {
  /** Primary dominant RGB triple formatted for CSS `rgb(var(...) / 20%)`, e.g. `"59 130 246"`. */
  primaryRgb: string;
  /** Secondary harmonious RGB triple for multi-tone ambient depth. */
  secondaryRgb: string;
  /** Soft accent RGB triple for 4-sided glow highlights. */
  accentRgb: string;
}

const paletteCache = new Map<string, AmbientColorPalette>();

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 1) + 1) % 1;
  if (s === 0) {
    const v = clampChannel(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  return [
    clampChannel(hue2rgb(hn + 1 / 3) * 255),
    clampChannel(hue2rgb(hn) * 255),
    clampChannel(hue2rgb(hn - 1 / 3) * 255),
  ];
}

/**
 * Classy Apple-Music-style ambient refinement:
 * lifts dull greys slightly, caps neon harshness, and derives a harmonious
 * secondary + accent hue so the backdrop feels refined and glass-friendly.
 */
function refineAmbientPalette(
  primary: [number, number, number],
  secondary?: [number, number, number],
): AmbientColorPalette {
  const [h1, s1, l1] = rgbToHsl(primary[0], primary[1], primary[2]);
  const refinedS1 = Math.max(0.28, Math.min(0.78, s1 < 0.12 ? 0.24 : s1 * 1.1));
  const refinedL1 = Math.max(0.42, Math.min(0.66, l1));
  const p = hslToRgb(h1, refinedS1, refinedL1);

  let sTuple: [number, number, number];
  if (secondary) {
    const [h2, s2, l2] = rgbToHsl(secondary[0], secondary[1], secondary[2]);
    sTuple = hslToRgb(
      h2,
      Math.max(0.26, Math.min(0.75, s2 < 0.12 ? 0.28 : s2 * 1.05)),
      Math.max(0.44, Math.min(0.68, l2)),
    );
  } else {
    sTuple = hslToRgb(h1 + 0.08, Math.max(0.3, refinedS1 * 0.92), Math.min(0.7, refinedL1 + 0.05));
  }

  const aTuple = hslToRgb(h1 - 0.07, Math.max(0.28, refinedS1 * 0.88), Math.min(0.72, refinedL1 + 0.06));

  return {
    primaryRgb: `${p[0]} ${p[1]} ${p[2]}`,
    secondaryRgb: `${sTuple[0]} ${sTuple[1]} ${sTuple[2]}`,
    accentRgb: `${aTuple[0]} ${aTuple[1]} ${aTuple[2]}`,
  };
}

/** Deterministic tasteful fallback if an external host blocks canvas pixel reads. */
function fallbackPaletteFromUrl(url: string): AmbientColorPalette {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = (hash * 31 + url.charCodeAt(i)) | 0;
  }
  const hue = (Math.abs(hash) % 360) / 360;
  const base = hslToRgb(hue, 0.52, 0.55);
  const alt = hslToRgb(hue + 0.09, 0.48, 0.58);
  return refineAmbientPalette(base, alt);
}

function loadImage(src: string, crossOrigin: boolean): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (crossOrigin) img.crossOrigin = "anonymous";
    img.decoding = "async";
    const timeout = window.setTimeout(() => reject(new Error("timeout")), 4500);
    img.onload = () => {
      window.clearTimeout(timeout);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timeout);
      reject(new Error("load-failed"));
    };
    img.src = src;
  });
}

function samplePaletteFromImage(img: HTMLImageElement): AmbientColorPalette | null {
  const size = 24;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  // Bucket colors by hue (12 buckets) + neutral fallback, ignoring near-white studio backgrounds
  const buckets = Array.from({ length: 12 }, () => ({ r: 0, g: 0, b: 0, weight: 0 }));
  let neutralR = 0;
  let neutralG = 0;
  let neutralB = 0;
  let neutralW = 0;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 140) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const [h, s, l] = rgbToHsl(r, g, b);

    // Skip pure white studio backgrounds and pure black shadows
    if (l > 0.94 || l < 0.06) continue;

    if (s < 0.14) {
      neutralR += r;
      neutralG += g;
      neutralB += b;
      neutralW += 1;
      continue;
    }

    const idx = Math.min(11, Math.floor(h * 12));
    // Weight saturated, mid-luminance product colors higher than washed-out edges
    const weight = (0.35 + s * 1.65) * (1 - Math.abs(l - 0.5));
    buckets[idx].r += r * weight;
    buckets[idx].g += g * weight;
    buckets[idx].b += b * weight;
    buckets[idx].weight += weight;
  }

  const ranked = buckets
    .filter((b) => b.weight > 0.4)
    .sort((a, b) => b.weight - a.weight);

  if (ranked.length > 0) {
    const top = ranked[0];
    const primary: [number, number, number] = [
      top.r / top.weight,
      top.g / top.weight,
      top.b / top.weight,
    ];
    const second = ranked[1];
    const secondary: [number, number, number] | undefined = second
      ? [second.r / second.weight, second.g / second.weight, second.b / second.weight]
      : undefined;
    return refineAmbientPalette(primary, secondary);
  }

  if (neutralW > 0) {
    return refineAmbientPalette([
      neutralR / neutralW,
      neutralG / neutralW,
      neutralB / neutralW,
    ]);
  }

  return null;
}

/**
 * Extracts a classy, glass-friendly dominant + secondary ambient color palette
 * from a product image URL. Uses Next.js same-origin image proxy first for
 * remote URLs so CORS never blocks pixel sampling, and caches results in memory.
 */
export async function extractImageAmbientPalette(
  imageUrl: string,
): Promise<AmbientColorPalette | null> {
  const clean = imageUrl?.trim();
  if (!clean || typeof window === "undefined") return null;

  const cached = paletteCache.get(clean);
  if (cached) return cached;

  const isRemote = /^https?:\/\//i.test(clean);
  const candidates = isRemote
    ? [`/_next/image?url=${encodeURIComponent(clean)}&w=64&q=50`, clean]
    : [clean];

  for (const src of candidates) {
    try {
      const img = await loadImage(src, true);
      const palette = samplePaletteFromImage(img);
      if (palette) {
        paletteCache.set(clean, palette);
        return palette;
      }
    } catch {
      // Try next candidate
    }
  }

  const fallback = fallbackPaletteFromUrl(clean);
  paletteCache.set(clean, fallback);
  return fallback;
}
