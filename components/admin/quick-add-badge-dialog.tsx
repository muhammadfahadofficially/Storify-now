"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast-notification";

export interface CreatedProductBadge {
  _id: string;
  name: string;
  slug: string;
  color: string;
  textColor: string;
  isActive: boolean;
  allowSellers: boolean;
  displayOrder: number;
}

interface QuickAddBadgeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  displayOrder?: number;
  onCreated: (badge: CreatedProductBadge) => void;
}

const COLOR_SWATCHES = [
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#6366f1",
  "#0ea5e9",
  "#ef4444",
  "#111827",
];

export function QuickAddBadgeDialog({
  open,
  onOpenChange,
  displayOrder = 0,
  onCreated,
}: QuickAddBadgeDialogProps) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#10b981");
  const [textColor, setTextColor] = useState("#ffffff");
  const [isActive, setIsActive] = useState(true);
  const [allowSellers, setAllowSellers] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Please enter a badge name");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/product-badges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          color,
          textColor,
          isActive,
          allowSellers,
          displayOrder,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || json?.error || "Could not create badge");
        return;
      }
      const created: CreatedProductBadge | undefined =
        json?.data?.badge ?? json?.badge;
      if (created) {
        onCreated(created);
      }
      setName("");
      onOpenChange(false);
      toast.success(`Badge "${trimmed}" added`);
    } catch {
      toast.error("Could not create badge");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Product Badge</DialogTitle>
          <DialogDescription>
            Create a custom badge for your products and cards.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="popup-badge-name">Badge Name</Label>
            <Input
              id="popup-badge-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Best Seller, Top Rated, New Drop"
              maxLength={40}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label>Quick Colors</Label>
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  aria-label={`Select color ${swatch}`}
                  style={{ backgroundColor: swatch }}
                  className={`h-7 w-7 rounded-full border-2 transition-transform active:scale-95 ${
                    color.toLowerCase() === swatch
                      ? "scale-110 border-foreground"
                      : "border-transparent"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="popup-badge-color">Badge Color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="popup-badge-color"
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded-md border bg-transparent p-1"
                />
                <Input
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-9 font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="popup-badge-text-color">Text Color</Label>
              <div className="flex items-center gap-2">
                <input
                  id="popup-badge-text-color"
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="h-9 w-11 cursor-pointer rounded-md border bg-transparent p-1"
                />
                <Input
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="h-9 font-mono text-xs"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center justify-between rounded-xl border px-3 py-2">
              <Label htmlFor="popup-badge-active" className="cursor-pointer text-xs font-medium">
                Active
              </Label>
              <Switch
                id="popup-badge-active"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border px-3 py-2">
              <Label htmlFor="popup-badge-sellers" className="cursor-pointer text-xs font-medium">
                Allow Sellers
              </Label>
              <Switch
                id="popup-badge-sellers"
                checked={allowSellers}
                onCheckedChange={setAllowSellers}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t pt-3">
            <span
              className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold shadow-sm"
              style={{ backgroundColor: color, color: textColor }}
            >
              {name.trim() || "Preview"}
            </span>
            <Button type="submit" disabled={saving} className="gap-1.5">
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Add Badge
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
