"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Edit2, Plus, Trash2, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { toast } from "@/components/ui/toast-notification";
import {
  QuickAddBadgeDialog,
  type CreatedProductBadge,
} from "@/components/admin/quick-add-badge-dialog";

export type AdminProductBadge = CreatedProductBadge;

const QUICK_PRESETS = [
  { name: "Best Seller", color: "#f59e0b", textColor: "#ffffff" },
  { name: "Top Rated", color: "#10b981", textColor: "#ffffff" },
  { name: "Trending", color: "#ec4899", textColor: "#ffffff" },
  { name: "Limited Edition", color: "#6366f1", textColor: "#ffffff" },
  { name: "New Drop", color: "#0ea5e9", textColor: "#ffffff" },
];

export function ProductBadgesManager() {
  const [badges, setBadges] = useState<AdminProductBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState("#10b981");
  const [editTextColor, setEditTextColor] = useState("#ffffff");

  const fetchBadges = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/product-badges", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load product badges");
      const json = await res.json();
      const list = json?.data?.badges ?? json?.badges ?? [];
      setBadges(Array.isArray(list) ? list : []);
    } catch {
      toast.error("Failed to load product badges");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBadges();
  }, [fetchBadges]);

  const handleQuickPreset = async (preset: (typeof QUICK_PRESETS)[number]) => {
    if (badges.some((b) => b.name.toLowerCase() === preset.name.toLowerCase())) {
      toast.info(`"${preset.name}" already exists`);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/product-badges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...preset,
          isActive: true,
          allowSellers: true,
          displayOrder: badges.length,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        const created = json?.data?.badge ?? json?.badge;
        if (created) {
          setBadges((prev) => [...prev, created]);
        } else {
          await fetchBadges();
        }
        toast.success(`Added "${preset.name}"`);
      } else {
        toast.error(json?.message || `Could not add "${preset.name}"`);
      }
    } catch {
      toast.error(`Could not add "${preset.name}"`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (
    badge: AdminProductBadge,
    field: "isActive" | "allowSellers",
    value: boolean,
  ) => {
    setBadges((prev) =>
      prev.map((b) => (b._id === badge._id ? { ...b, [field]: value } : b)),
    );
    try {
      const res = await fetch(`/api/product-badges/${badge._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      if (!res.ok) {
        setBadges((prev) =>
          prev.map((b) => (b._id === badge._id ? { ...b, [field]: !value } : b)),
        );
        toast.error("Failed to update badge");
      }
    } catch {
      setBadges((prev) =>
        prev.map((b) => (b._id === badge._id ? { ...b, [field]: !value } : b)),
      );
      toast.error("Failed to update badge");
    }
  };

  const startEdit = (badge: AdminProductBadge) => {
    setEditingId(badge._id);
    setEditName(badge.name);
    setEditColor(badge.color);
    setEditTextColor(badge.textColor);
  };

  const saveEdit = async (id: string) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    const prevBadges = badges;
    setBadges((prev) =>
      prev.map((b) =>
        b._id === id
          ? { ...b, name: trimmed, color: editColor, textColor: editTextColor }
          : b,
      ),
    );
    setEditingId(null);

    try {
      const res = await fetch(`/api/product-badges/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmed,
          color: editColor,
          textColor: editTextColor,
        }),
      });
      if (res.ok) {
        toast.success("Badge updated");
      } else {
        setBadges(prevBadges);
        toast.error("Failed to update badge");
      }
    } catch {
      setBadges(prevBadges);
      toast.error("Failed to update badge");
    }
  };

  const handleDelete = async (badge: AdminProductBadge) => {
    if (!window.confirm(`Delete badge "${badge.name}"? It will also be removed from products.`)) {
      return;
    }
    const prevBadges = badges;
    setBadges((prev) => prev.filter((b) => b._id !== badge._id));
    try {
      const res = await fetch(`/api/product-badges/${badge._id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success(`Deleted "${badge.name}"`);
      } else {
        setBadges(prevBadges);
        toast.error("Failed to delete badge");
      }
    } catch {
      setBadges(prevBadges);
      toast.error("Failed to delete badge");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Award className="h-6 w-6 text-primary" />
            Product Badges
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create custom badges like Best Seller or Top Rated, and choose whether sellers can assign them.
          </p>
        </div>

        <Button onClick={() => setAddOpen(true)} className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add Badge
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Quick Add Presets</CardTitle>
          <CardDescription>
            Tap any preset to add it instantly, or click Add Badge above for a custom badge.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                disabled={saving}
                onClick={() => void handleQuickPreset(preset)}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition hover:bg-muted active:scale-[0.97]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: preset.color }}
                />
                + {preset.name}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All Badges ({badges.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading badges...</p>
          ) : badges.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No badges yet. Tap Add Badge or pick a quick preset above.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAddOpen(true)}
                className="mt-3 gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Add Badge
              </Button>
            </div>
          ) : (
            <div className="divide-y">
              {badges.map((badge) => {
                const isEditing = editingId === badge._id;
                return (
                  <div
                    key={badge._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {isEditing ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="h-8 w-40 text-sm"
                            maxLength={40}
                          />
                          <input
                            type="color"
                            value={editColor}
                            onChange={(e) => setEditColor(e.target.value)}
                            className="h-8 w-9 cursor-pointer rounded border p-0.5"
                            title="Badge color"
                          />
                          <input
                            type="color"
                            value={editTextColor}
                            onChange={(e) => setEditTextColor(e.target.value)}
                            className="h-8 w-9 cursor-pointer rounded border p-0.5"
                            title="Text color"
                          />
                        </div>
                      ) : (
                        <span
                          className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold shadow-sm"
                          style={{ backgroundColor: badge.color, color: badge.textColor }}
                        >
                          {badge.name}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Active</span>
                        <Switch
                          checked={badge.isActive}
                          onCheckedChange={(v) => void handleToggle(badge, "isActive", v)}
                        />
                      </label>
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Sellers</span>
                        <Switch
                          checked={badge.allowSellers}
                          onCheckedChange={(v) => void handleToggle(badge, "allowSellers", v)}
                        />
                      </label>

                      {isEditing ? (
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => void saveEdit(badge._id)}
                            aria-label="Save badge"
                          >
                            <Check className="h-4 w-4 text-emerald-600" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                            aria-label="Cancel edit"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => startEdit(badge)}
                            aria-label={`Edit ${badge.name}`}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => void handleDelete(badge)}
                            aria-label={`Delete ${badge.name}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <QuickAddBadgeDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        displayOrder={badges.length}
        onCreated={(created) => setBadges((prev) => [...prev, created])}
      />
    </div>
  );
}
