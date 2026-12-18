"use client";

import { useState, type CSSProperties } from "react";
import {
  ArrowLeft,
  MapPin,
  Moon,
  Plus,
  Search,
  Share2,
  ShoppingBag,
  Store,
  Sun,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { IconLibraryPicker } from "@/components/admin/online-store/icon-library-picker";
import {
  IconLibraryGlyph,
  type IconLibraryKey,
} from "@/lib/site-config/icon-library";
import type { HeaderSettings } from "@/lib/site-config/header-config";
import type { PreviewBrand } from "@/components/admin/online-store/header-studio/header-studio-preview";
import { cn } from "@/lib/utils";

interface MobileHeaderEditorProps {
  mobile: HeaderSettings["mobile"];
  brand: PreviewBrand;
  onChange: (patch: Partial<HeaderSettings["mobile"]>) => void;
}

export function MobileHeaderEditor({
  mobile,
  brand,
  onChange,
}: MobileHeaderEditorProps) {
  const [previewDark, setPreviewDark] = useState(false);
  const [previewProductMode, setPreviewProductMode] = useState(false);

  const logoSrc =
    previewDark && brand.darkLogoUrl ? brand.darkLogoUrl : brand.logoUrl;
  const storeName = brand.storeName || "Your Store";
  const menuLabel = mobile.menuButtonLabel?.trim() || "Menu";
  const menuIcon = (mobile.menuButtonIcon || "menu") as IconLibraryKey;
  const opacity = Math.min(100, Math.max(0, Math.round(mobile.bgOpacity ?? 75)));
  const alpha = opacity / 100;
  const placeholders =
    mobile.searchPlaceholders && mobile.searchPlaceholders.length > 0
      ? mobile.searchPlaceholders
      : ["Search products..."];

  const pillSurfaceStyle: CSSProperties = {
    backgroundColor: previewDark
      ? `rgba(24, 24, 27, ${alpha})`
      : `rgba(255, 255, 255, ${alpha})`,
  };

  const updatePlaceholder = (index: number, value: string) => {
    const next = [...placeholders];
    next[index] = value;
    onChange({ searchPlaceholders: next });
  };

  const addPlaceholder = () => {
    if (placeholders.length >= 8) return;
    onChange({
      searchPlaceholders: [...placeholders, "Search new arrivals..."],
    });
  };

  const removePlaceholder = (index: number) => {
    if (placeholders.length <= 1) return;
    onChange({
      searchPlaceholders: placeholders.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-4">
      {/* Live Mobile Header Preview */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Mobile Header Preview</CardTitle>
              <CardDescription>
                Preview storefront and product-page back mode with live glass transparency.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewProductMode((prev) => !prev)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  previewProductMode
                    ? "border-primary bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {previewProductMode ? "Product Page" : "Storefront"}
              </button>
              <button
                type="button"
                onClick={() => setPreviewDark((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {previewDark ? (
                  <>
                    <Sun className="h-3.5 w-3.5" />
                    Light
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    Dark
                  </>
                )}
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              "mx-auto w-full max-w-[390px] overflow-hidden rounded-2xl border p-3 transition-colors",
              previewDark
                ? "border-neutral-800 bg-gradient-to-br from-neutral-900 via-indigo-950/60 to-neutral-950 text-white"
                : "border-neutral-200 bg-gradient-to-br from-sky-100 via-white to-amber-100 text-neutral-900",
            )}
          >
            {mobile.style === "glass-pill" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  {previewProductMode ? (
                    <span
                      style={pillSurfaceStyle}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold",
                        previewDark ? "border-white/15" : "border-black/10",
                        (mobile.glassy || opacity < 100) && "backdrop-blur-xl",
                      )}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back
                    </span>
                  ) : (
                    <div
                      style={pillSurfaceStyle}
                      className={cn(
                        "inline-flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border px-2.5",
                        previewDark ? "border-white/15" : "border-black/10",
                        (mobile.glassy || opacity < 100) && "backdrop-blur-xl",
                      )}
                    >
                      {(mobile.showLogo || mobile.showBrandName) ? (
                        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                          {mobile.showLogo && logoSrc ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={logoSrc}
                              alt={storeName}
                              className="h-4 max-w-[64px] object-contain"
                            />
                          ) : mobile.showLogo ? (
                            <Store className="h-4 w-4 shrink-0 text-primary" />
                          ) : null}
                          {mobile.showBrandName && (!logoSrc || !mobile.showLogo) ? (
                            <span className="max-w-[72px] truncate text-xs font-bold leading-none">
                              {storeName}
                            </span>
                          ) : null}
                        </div>
                      ) : null}

                      {(mobile.showLogo || mobile.showBrandName) && mobile.showSearch ? (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-3.5 w-px shrink-0",
                            previewDark ? "bg-white/25" : "bg-black/20",
                          )}
                        />
                      ) : null}

                      {mobile.showSearch ? (
                        <span className="inline-flex min-w-0 flex-1 items-center gap-1.5 truncate text-[11px] opacity-70">
                          <Search className="h-3 w-3 shrink-0" />
                          <span className="truncate">{placeholders[0]}</span>
                        </span>
                      ) : null}
                    </div>
                  )}

                  {/* Right buttons: Theme + Share (+ optional Cart/Menu) */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    {mobile.showCartButton ? (
                      <span
                        style={pillSurfaceStyle}
                        className={cn(
                          "inline-flex h-9 w-9 items-center justify-center rounded-full border",
                          previewDark ? "border-white/15" : "border-black/10",
                          (mobile.glassy || opacity < 100) && "backdrop-blur-xl",
                        )}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                      </span>
                    ) : null}

                    {mobile.showThemeToggle ? (
                      <button
                        type="button"
                        onClick={() => setPreviewDark((prev) => !prev)}
                        style={pillSurfaceStyle}
                        className={cn(
                          "inline-flex h-9 w-9 items-center justify-center rounded-full border",
                          previewDark ? "border-white/15" : "border-black/10",
                          (mobile.glassy || opacity < 100) && "backdrop-blur-xl",
                        )}
                        aria-label="Toggle preview theme"
                      >
                        {previewDark ? (
                          <Sun className="h-3.5 w-3.5" />
                        ) : (
                          <Moon className="h-3.5 w-3.5" />
                        )}
                      </button>
                    ) : null}

                    {mobile.showShareButton ? (
                      <span
                        style={pillSurfaceStyle}
                        className={cn(
                          "inline-flex h-9 w-9 items-center justify-center rounded-full border",
                          previewDark ? "border-white/15" : "border-black/10",
                          (mobile.glassy || opacity < 100) && "backdrop-blur-xl",
                        )}
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </span>
                    ) : null}

                    {mobile.showMenuButton ? (
                      <span
                        style={pillSurfaceStyle}
                        className={cn(
                          "inline-flex h-9 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold leading-none",
                          previewDark ? "border-white/15" : "border-black/10",
                          (mobile.glassy || opacity < 100) && "backdrop-blur-xl",
                        )}
                      >
                        <IconLibraryGlyph name={menuIcon} className="h-3.5 w-3.5 shrink-0" />
                        <span className="whitespace-nowrap">{menuLabel}</span>
                      </span>
                    ) : null}
                  </div>
                </div>

                {/* Sub-row Location pill */}
                {!previewProductMode && mobile.showLocation ? (
                  <div className="flex items-center">
                    <span
                      style={pillSurfaceStyle}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium leading-none",
                        previewDark ? "border-white/15" : "border-black/10",
                        (mobile.glassy || opacity < 100) && "backdrop-blur-xl",
                      )}
                    >
                      <MapPin className="h-3 w-3 shrink-0" />
                      Your City
                    </span>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                {previewProductMode ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    {mobile.showLogo ? <Store className="h-5 w-5 text-primary" /> : null}
                    {mobile.showBrandName ? (
                      <span className="text-sm font-bold">{storeName}</span>
                    ) : null}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  {mobile.showThemeToggle ? (
                    previewDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
                  ) : null}
                  {mobile.showShareButton ? <Share2 className="h-4 w-4" /> : null}
                  {mobile.showCartButton ? <ShoppingBag className="h-4 w-4" /> : null}
                  {mobile.showMenuButton ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium">
                      <IconLibraryGlyph name={menuIcon} className="h-4 w-4" />
                      {menuLabel}
                    </span>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Mobile Header Settings */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Mobile Header Settings</CardTitle>
          <CardDescription>
            Control visibility, glass transparency, scroll behavior, and auto-typing search texts.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Style selector */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Header Style</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onChange({ style: "glass-pill" })}
                className={cn(
                  "rounded-xl border p-3 text-left transition-colors",
                  mobile.style === "glass-pill"
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border hover:bg-muted/50",
                )}
              >
                <div className="text-sm font-semibold">Glass Pill (Default)</div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Rounded Logo | Search pill, Theme &amp; Share buttons, and Location sub-row.
                </p>
              </button>
              <button
                type="button"
                onClick={() => onChange({ style: "classic" })}
                className={cn(
                  "rounded-xl border p-3 text-left transition-colors",
                  mobile.style === "classic"
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border hover:bg-muted/50",
                )}
              >
                <div className="text-sm font-semibold">Classic Compact</div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Traditional compact header with search and location bars below.
                </p>
              </button>
            </div>
          </div>

          {/* Transparency Ratio Slider */}
          <div className="space-y-2 rounded-xl border p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-medium">Background Opacity (Transparency)</div>
                <p className="text-xs text-muted-foreground">
                  Lower percentage = more transparent glass; 100% = solid background.
                </p>
              </div>
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold tabular-nums">
                {opacity}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={opacity}
              aria-label="Mobile header background opacity"
              onChange={(e) =>
                onChange({
                  bgOpacity: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                })
              }
              className="h-2 w-full cursor-pointer accent-primary"
            />
          </div>

          {/* Independent Visibility & Behavior Toggles */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ToggleRow
              label="Frosted Glass Blur"
              hint="Soft frosted glass blur behind header pills"
              checked={mobile.glassy}
              onCheckedChange={(glassy) => onChange({ glassy })}
            />
            <ToggleRow
              label="Hide on Scroll Down"
              hint="Smoothly hides with the bottom bar on scroll down and glides back on scroll up"
              checked={mobile.hideOnScroll}
              onCheckedChange={(hideOnScroll) => onChange({ hideOnScroll })}
            />
            <ToggleRow
              label="Show Store Logo"
              hint="Display your uploaded logo or store icon"
              checked={mobile.showLogo}
              onCheckedChange={(showLogo) => onChange({ showLogo })}
            />
            <ToggleRow
              label="Show Brand Name"
              hint="Display store name text when no logo image is set"
              checked={mobile.showBrandName}
              onCheckedChange={(showBrandName) => onChange({ showBrandName })}
            />
            <ToggleRow
              label="Show Search Bar"
              hint="Auto-typing search bar inside the top row"
              checked={mobile.showSearch}
              onCheckedChange={(showSearch) => onChange({ showSearch })}
            />
            <ToggleRow
              label="Show Location Pill"
              hint="Display city/delivery selector below the top bar"
              checked={mobile.showLocation}
              onCheckedChange={(showLocation) => onChange({ showLocation })}
            />
            <ToggleRow
              label="Show Dark / Light Toggle"
              hint="Theme switcher button on the top right"
              checked={mobile.showThemeToggle}
              onCheckedChange={(showThemeToggle) => onChange({ showThemeToggle })}
            />
            <ToggleRow
              label="Show Share Button"
              hint="Share current page (native share or copy link)"
              checked={mobile.showShareButton}
              onCheckedChange={(showShareButton) => onChange({ showShareButton })}
            />
            <ToggleRow
              label="Show Menu Button"
              hint="Optional menu button on the top right"
              checked={mobile.showMenuButton}
              onCheckedChange={(showMenuButton) => onChange({ showMenuButton })}
            />
            <ToggleRow
              label="Show Cart Icon"
              hint="Optional cart shortcut in the mobile top bar"
              checked={mobile.showCartButton}
              onCheckedChange={(showCartButton) => onChange({ showCartButton })}
            />
          </div>

          {/* Auto-typing search placeholder phrases */}
          {mobile.showSearch ? (
            <div className="space-y-3 rounded-xl border bg-muted/20 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium">Auto-Typing Search Texts</div>
                  <p className="text-xs text-muted-foreground">
                    Phrases that type automatically inside the mobile search bar.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={placeholders.length >= 8}
                  onClick={addPlaceholder}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add text
                </Button>
              </div>
              <div className="space-y-2">
                {placeholders.map((phrase, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input
                      value={phrase}
                      maxLength={60}
                      placeholder="Search products..."
                      onChange={(e) => updatePlaceholder(idx, e.target.value)}
                      className="h-9 text-xs"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      disabled={placeholders.length <= 1}
                      onClick={() => removePlaceholder(idx)}
                      aria-label="Remove search text"
                      className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Menu button text + Icon Library picker */}
          {mobile.showMenuButton ? (
            <div className="grid grid-cols-1 gap-4 rounded-xl border bg-muted/20 p-3.5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mobile-menu-btn-label" className="text-xs font-medium">
                  Menu Button Text
                </Label>
                <Input
                  id="mobile-menu-btn-label"
                  value={mobile.menuButtonLabel}
                  maxLength={16}
                  placeholder="Menu"
                  onChange={(e) => onChange({ menuButtonLabel: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Menu Button Icon</Label>
                <IconLibraryPicker
                  value={menuIcon}
                  onChange={(icon) => onChange({ menuButtonIcon: icon })}
                  className="w-full"
                />
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
      <div className="min-w-0">
        <div className="text-sm font-medium leading-tight">{label}</div>
        <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
