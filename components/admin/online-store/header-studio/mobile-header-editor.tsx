"use client";

import { useState } from "react";
import { MapPin, Moon, ShoppingBag, Store, Sun } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { IconLibraryPicker } from "@/components/admin/online-store/icon-library-picker";
import { IconLibraryGlyph, type IconLibraryKey } from "@/lib/site-config/icon-library";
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

  const logoSrc = previewDark && brand.darkLogoUrl ? brand.darkLogoUrl : brand.logoUrl;
  const storeName = brand.storeName || "Your Store";
  const menuLabel = mobile.menuButtonLabel?.trim() || "Menu";
  const menuIcon = (mobile.menuButtonIcon || "menu") as IconLibraryKey;

  return (
    <div className="space-y-4">
      {/* Live Mobile Header Preview */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Mobile Header Preview</CardTitle>
              <CardDescription>
                Live preview of how your top bar looks on phones.
              </CardDescription>
            </div>
            <button
              type="button"
              onClick={() => setPreviewDark((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {previewDark ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  Light preview
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  Dark preview
                </>
              )}
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div
            className={cn(
              "mx-auto w-full max-w-[390px] overflow-hidden rounded-2xl border p-3 transition-colors",
              previewDark
                ? "border-neutral-800 bg-gradient-to-b from-neutral-900 to-neutral-950 text-white"
                : "border-neutral-200 bg-gradient-to-b from-slate-100 to-white text-neutral-900",
            )}
          >
            {mobile.style === "glass-pill" ? (
              <div className="flex items-center justify-between gap-2">
                {/* Left Rounded Glassy Pill: Logo | Location */}
                <div
                  className={cn(
                    "inline-flex min-w-0 max-w-[66%] items-center gap-2 rounded-full border px-2.5 py-1.5",
                    mobile.glassy
                      ? previewDark
                        ? "border-white/15 bg-white/[0.08] backdrop-blur-md"
                        : "border-black/10 bg-white/75 shadow-xs backdrop-blur-md"
                      : previewDark
                        ? "border-neutral-700 bg-neutral-800"
                        : "border-neutral-200 bg-neutral-100",
                  )}
                >
                  <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                    {logoSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logoSrc}
                        alt={storeName}
                        className="h-5 max-w-[74px] object-contain"
                      />
                    ) : (
                      <>
                        <Store className="h-4 w-4 shrink-0 text-primary" />
                        <span className="max-w-[76px] truncate text-xs font-bold leading-none">
                          {storeName}
                        </span>
                      </>
                    )}
                  </div>

                  {mobile.showLocation ? (
                    <>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-3.5 w-px shrink-0",
                          previewDark ? "bg-white/25" : "bg-black/20",
                        )}
                      />
                      <span className="inline-flex min-w-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium leading-none opacity-85">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">Your City</span>
                      </span>
                    </>
                  ) : null}
                </div>

                {/* Right Controls: Theme Toggle + Menu */}
                <div className="flex shrink-0 items-center gap-1.5">
                  {mobile.showCartButton ? (
                    <span
                      className={cn(
                        "inline-flex h-8 w-8 items-center justify-center rounded-full border",
                        mobile.glassy
                          ? previewDark
                            ? "border-white/15 bg-white/[0.08]"
                            : "border-black/10 bg-white/75"
                          : previewDark
                            ? "border-neutral-700 bg-neutral-800"
                            : "border-neutral-200 bg-neutral-100",
                      )}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                    </span>
                  ) : null}

                  {mobile.showThemeToggle ? (
                    <button
                      type="button"
                      onClick={() => setPreviewDark((prev) => !prev)}
                      className={cn(
                        "inline-flex h-8 w-8 items-center justify-center rounded-full border",
                        mobile.glassy
                          ? previewDark
                            ? "border-white/15 bg-white/[0.08]"
                            : "border-black/10 bg-white/75"
                          : previewDark
                            ? "border-neutral-700 bg-neutral-800"
                            : "border-neutral-200 bg-neutral-100",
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

                  {mobile.showMenuButton ? (
                    <span
                      className={cn(
                        "inline-flex h-8 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold leading-none",
                        mobile.glassy
                          ? previewDark
                            ? "border-white/15 bg-white/[0.08]"
                            : "border-black/10 bg-white/75"
                          : previewDark
                            ? "border-neutral-700 bg-neutral-800"
                            : "border-neutral-200 bg-neutral-100",
                      )}
                    >
                      <IconLibraryGlyph name={menuIcon} className="h-3.5 w-3.5 shrink-0" />
                      <span className="whitespace-nowrap">{menuLabel}</span>
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Store className="h-5 w-5 text-primary" />
                  <span className="text-sm font-bold">{storeName}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  {mobile.showThemeToggle ? (
                    previewDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />
                  ) : null}
                  <ShoppingBag className="h-4 w-4" />
                  {mobile.showMenuButton ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium">
                      <IconLibraryGlyph name={menuIcon} className="h-4 w-4" />
                      {menuLabel}
                    </span>
                  ) : null}
                </div>
              </div>
            )}

            {mobile.showSearch ? (
              <div
                className={cn(
                  "mt-2.5 rounded-full border px-3 py-1.5 text-[11px] opacity-60",
                  previewDark ? "border-white/15 bg-white/5" : "border-black/10 bg-white",
                )}
              >
                Search products...
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Mobile Header Controls */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Mobile Header Settings</CardTitle>
          <CardDescription>
            Choose what appears in the top bar on mobile devices.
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
                  Rounded Logo | Location pill on the left, Dark/Light &amp; Menu on the right.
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
                  Simple logo on the left and cart icon on the right.
                </p>
              </button>
            </div>
          </div>

          {/* Toggle switches */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <ToggleRow
              label="Frosted Glass Effect"
              hint="Soft glassy look on the top pill and buttons"
              checked={mobile.glassy}
              onCheckedChange={(glassy) => onChange({ glassy })}
            />
            <ToggleRow
              label="Show Location Next to Logo"
              hint="Logo | Location together in one line"
              checked={mobile.showLocation}
              onCheckedChange={(showLocation) => onChange({ showLocation })}
            />
            <ToggleRow
              label="Show Dark / Light Toggle"
              hint="Let shoppers switch theme from the top bar"
              checked={mobile.showThemeToggle}
              onCheckedChange={(showThemeToggle) => onChange({ showThemeToggle })}
            />
            <ToggleRow
              label="Show Menu Button"
              hint="Menu icon and label on the right side"
              checked={mobile.showMenuButton}
              onCheckedChange={(showMenuButton) => onChange({ showMenuButton })}
            />
            <ToggleRow
              label="Show Cart Icon in Top Bar"
              hint="Optional if Cart is already in the Bottom Bar"
              checked={mobile.showCartButton}
              onCheckedChange={(showCartButton) => onChange({ showCartButton })}
            />
            <ToggleRow
              label="Show Search Row Below Header"
              hint="Display a search bar underneath the mobile top bar"
              checked={mobile.showSearch}
              onCheckedChange={(showSearch) => onChange({ showSearch })}
            />
          </div>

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
