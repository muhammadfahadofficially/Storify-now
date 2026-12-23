"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Award,
  Edit2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/toast-notification";

export interface AdminProductBadge {
  _id: string;
  name: string;
  slug: string;
  color: string;
  textColor: string;
  isActive: boolean;
  allowSellers: boolean;
  displayOrder: number;
}

type LoadErrorKind = "unauthorized" | "server" | "network" | "malformed";

interface LoadErrorState {
  kind: LoadErrorKind;
  message: string;
  status?: number;
}

const HEX_COLOR_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

const QUICK_PRESETS = [
  { name: "Best Seller", color: "#18181b", textColor: "#ffffff" },
  { name: "Top Rated", color: "#10b981", textColor: "#ffffff" },
  { name: "Trending", color: "#ec4899", textColor: "#ffffff" },
  { name: "Limited Edition", color: "#6366f1", textColor: "#ffffff" },
  { name: "New Drop", color: "#0f172a", textColor: "#ffffff" },
];

async function safeParseJson(res: Response): Promise<Record<string, unknown> | null> {
  try {
    const data = await res.json();
    return data && typeof data === "object" ? (data as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function extractErrorMessage(
  json: Record<string, unknown> | null,
  fallback: string,
): string {
  if (!json) return fallback;
  if (typeof json.error === "string" && json.error.trim()) return json.error;
  if (typeof json.message === "string" && json.message.trim()) return json.message;
  const errObj = json.error as Record<string, unknown> | undefined;
  if (errObj && typeof errObj.message === "string" && errObj.message.trim()) {
    return errObj.message;
  }
  return fallback;
}

export function ProductBadgesManager() {
  const [badges, setBadges] = useState<AdminProductBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<LoadErrorState | null>(null);
  const [saving, setSaving] = useState(false);

  // Dialog state for Add / Edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBadge, setEditingBadge] = useState<AdminProductBadge | null>(null);
  const [formName, setFormName] = useState("");
  const [formColor, setFormColor] = useState("#18181b");
  const [formTextColor, setFormTextColor] = useState("#ffffff");
  const [formAllowSellers, setFormAllowSellers] = useState(true);
  const [formIsActive, setFormIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete confirmation dialog state
  const [deletingBadge, setDeletingBadge] = useState<AdminProductBadge | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchBadges = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/product-badges", { cache: "no-store" });
      const json = await safeParseJson(res);

      if (!res.ok) {
        const isAuth = res.status === 401 || res.status === 403;
        const msg = extractErrorMessage(
          json,
          isAuth
            ? "You do not have permission to view or manage product badges."
            : `Server returned status ${res.status} while loading product badges.`,
        );
        setLoadError({
          kind: isAuth ? "unauthorized" : "server",
          message: msg,
          status: res.status,
        });
        toast.error(msg);
        return;
      }

      const dataObj = json?.data as Record<string, unknown> | undefined;
      const list = dataObj?.badges ?? json?.badges;
      if (!Array.isArray(list)) {
        const msg = "Unexpected response format while loading product badges.";
        setLoadError({ kind: "malformed", message: msg, status: res.status });
        toast.error(msg);
        return;
      }

      setBadges(list as AdminProductBadge[]);
    } catch {
      const msg = "Network error while loading product badges. Check your connection and try again.";
      setLoadError({ kind: "network", message: msg });
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBadges();
  }, [fetchBadges]);

  const openCreateDialog = () => {
    setEditingBadge(null);
    setFormName("");
    setFormColor("#18181b");
    setFormTextColor("#ffffff");
    setFormIsActive(true);
    setFormAllowSellers(true);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditDialog = (badge: AdminProductBadge) => {
    setEditingBadge(badge);
    setFormName(badge.name);
    setFormColor(badge.color || "#18181b");
    setFormTextColor(badge.textColor || "#ffffff");
    setFormIsActive(badge.isActive);
    setFormAllowSellers(badge.allowSellers);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmitDialog = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = formName.trim();
    if (!trimmed) {
      setFormError("Please enter a badge name.");
      return;
    }
    if (trimmed.length > 40) {
      setFormError("Badge name must be 40 characters or fewer.");
      return;
    }
    if (!HEX_COLOR_RE.test(formColor.trim()) || !HEX_COLOR_RE.test(formTextColor.trim())) {
      setFormError("Please enter valid hex colors (for example #18181b and #ffffff).");
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      if (editingBadge) {
        const res = await fetch(`/api/product-badges/${editingBadge._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: trimmed,
            color: formColor.trim(),
            textColor: formTextColor.trim(),
            isActive: formIsActive,
            allowSellers: formAllowSellers,
          }),
        });
        const json = await safeParseJson(res);
        if (!res.ok) {
          const msg = extractErrorMessage(json, "Could not update badge.");
          setFormError(msg);
          toast.error(msg);
          return;
        }
        const dataObj = json?.data as Record<string, unknown> | undefined;
        const updated = (dataObj?.badge ?? json?.badge) as AdminProductBadge | undefined;
        setBadges((prev) =>
          prev.map((b) =>
            b._id === editingBadge._id
              ? updated ?? {
                  ...b,
                  name: trimmed,
                  color: formColor.trim(),
                  textColor: formTextColor.trim(),
                  isActive: formIsActive,
                  allowSellers: formAllowSellers,
                }
              : b,
          ),
        );
        setDialogOpen(false);
        toast.success(`Updated badge "${trimmed}"`);
      } else {
        const res = await fetch("/api/product-badges", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: trimmed,
            color: formColor.trim(),
            textColor: formTextColor.trim(),
            isActive: formIsActive,
            allowSellers: formAllowSellers,
            displayOrder: badges.length,
          }),
        });
        const json = await safeParseJson(res);
        if (!res.ok) {
          const msg = extractErrorMessage(json, "Could not create badge.");
          setFormError(msg);
          toast.error(msg);
          return;
        }
        const dataObj = json?.data as Record<string, unknown> | undefined;
        const created = (dataObj?.badge ?? json?.badge) as AdminProductBadge | undefined;
        if (created) {
          setBadges((prev) => [...prev, created]);
        } else {
          await fetchBadges();
        }
        setDialogOpen(false);
        toast.success(`Badge "${trimmed}" created`);
      }
    } catch {
      const msg = "Network error while saving badge.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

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
      const json = await safeParseJson(res);
      if (!res.ok) {
        toast.error(extractErrorMessage(json, `Could not add "${preset.name}"`));
        return;
      }
      const dataObj = json?.data as Record<string, unknown> | undefined;
      const created = (dataObj?.badge ?? json?.badge) as AdminProductBadge | undefined;
      if (created) {
        setBadges((prev) => [...prev, created]);
      } else {
        await fetchBadges();
      }
      toast.success(`Added "${preset.name}"`);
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
    const previous = badge[field];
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
        const json = await safeParseJson(res);
        setBadges((prev) =>
          prev.map((b) => (b._id === badge._id ? { ...b, [field]: previous } : b)),
        );
        toast.error(extractErrorMessage(json, "Failed to update badge"));
      }
    } catch {
      setBadges((prev) =>
        prev.map((b) => (b._id === badge._id ? { ...b, [field]: previous } : b)),
      );
      toast.error("Network error while updating badge");
    }
  };

  const confirmDelete = async () => {
    if (!deletingBadge) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/product-badges/${deletingBadge._id}`, {
        method: "DELETE",
      });
      const json = await safeParseJson(res);
      if (!res.ok) {
        toast.error(extractErrorMessage(json, "Failed to delete badge"));
        return;
      }
      setBadges((prev) => prev.filter((b) => b._id !== deletingBadge._id));
      toast.success(`Deleted "${deletingBadge.name}"`);
      setDeletingBadge(null);
    } catch {
      toast.error("Network error while deleting badge");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Award className="h-6 w-6 text-primary" />
            Product Badges
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create custom badges like Best Seller or Top Rated, and choose whether sellers can assign them to their products.
          </p>
        </div>
        <Button
          type="button"
          onClick={openCreateDialog}
          disabled={loading || loadError?.kind === "unauthorized"}
          className="gap-1.5 rounded-full px-4 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" />
          Add Badge
        </Button>
      </div>

      {!loadError && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Quick Presets</CardTitle>
            <CardDescription>
              Tap a preset to add it immediately, or use Add Badge for custom colors and permissions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-2">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  disabled={saving || loading}
                  onClick={() => void handleQuickPreset(preset)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium transition hover:bg-muted active:scale-[0.98] disabled:opacity-50"
                >
                  <Plus className="h-3 w-3 text-muted-foreground" />
                  <span>{preset.name}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">
            All Badges {!loading && !loadError ? `(${badges.length})` : ""}
          </CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void fetchBadges()}
            disabled={loading}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3 py-2" aria-busy="true" aria-label="Loading product badges">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-4 py-2">
                  <Skeleton className="h-7 w-32 rounded-full" />
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-8 w-16 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-8 text-center"
            >
              {loadError.kind === "unauthorized" ? (
                <Lock className="h-7 w-7 text-destructive" />
              ) : (
                <AlertCircle className="h-7 w-7 text-destructive" />
              )}
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  {loadError.kind === "unauthorized"
                    ? "Access denied"
                    : "Could not load product badges"}
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                  {loadError.message}
                </p>
              </div>
              {loadError.kind !== "unauthorized" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void fetchBadges()}
                  className="mt-1 gap-1.5 rounded-full"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </Button>
              )}
            </div>
          ) : badges.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No badges yet. Create your first badge or add a quick preset above.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openCreateDialog}
                className="gap-1.5 rounded-full"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Badge
              </Button>
            </div>
          ) : (
            <div className="divide-y">
              {badges.map((badge) => (
                <div
                  key={badge._id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold shadow-sm"
                      style={{ backgroundColor: badge.color, color: badge.textColor }}
                    >
                      {badge.name}
                    </span>
                    <span className="truncate text-sm font-medium text-foreground">
                      {badge.name}
                    </span>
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

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => openEditDialog(badge)}
                        aria-label={`Edit ${badge.name}`}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => setDeletingBadge(badge)}
                        aria-label={`Delete ${badge.name}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Badge Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => !saving && setDialogOpen(open)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingBadge ? "Edit Badge" : "Add New Badge"}</DialogTitle>
            <DialogDescription>
              Configure the badge label, colors, and visibility. Changes sync automatically to product cards.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitDialog} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="dialog-badge-name">Badge Name</Label>
              <Input
                id="dialog-badge-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Best Seller, Top Rated, Limited Edition"
                maxLength={40}
                autoFocus
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="dialog-badge-color">Badge Color</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="dialog-badge-color"
                    type="color"
                    value={HEX_COLOR_RE.test(formColor) ? formColor : "#18181b"}
                    onChange={(e) => setFormColor(e.target.value)}
                    className="h-9 w-11 shrink-0 cursor-pointer rounded-md border bg-transparent p-1"
                  />
                  <Input
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    className="font-mono text-xs"
                    aria-label="Badge hex color"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dialog-badge-text-color">Text Color</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="dialog-badge-text-color"
                    type="color"
                    value={HEX_COLOR_RE.test(formTextColor) ? formTextColor : "#ffffff"}
                    onChange={(e) => setFormTextColor(e.target.value)}
                    className="h-9 w-11 shrink-0 cursor-pointer rounded-md border bg-transparent p-1"
                  />
                  <Input
                    value={formTextColor}
                    onChange={(e) => setFormTextColor(e.target.value)}
                    className="font-mono text-xs"
                    aria-label="Text hex color"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                <Label htmlFor="dialog-badge-active" className="cursor-pointer text-sm">
                  Active
                </Label>
                <Switch
                  id="dialog-badge-active"
                  checked={formIsActive}
                  onCheckedChange={setFormIsActive}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border px-3 py-2">
                <Label htmlFor="dialog-badge-sellers" className="cursor-pointer text-sm">
                  Allow Sellers
                </Label>
                <Switch
                  id="dialog-badge-sellers"
                  checked={formAllowSellers}
                  onCheckedChange={setFormAllowSellers}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2.5">
              <span className="text-xs text-muted-foreground">Live preview</span>
              <span
                className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold shadow-sm"
                style={{
                  backgroundColor: HEX_COLOR_RE.test(formColor) ? formColor : "#18181b",
                  color: HEX_COLOR_RE.test(formTextColor) ? formTextColor : "#ffffff",
                }}
              >
                {formName.trim() || "Badge Preview"}
              </span>
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {formError}
              </p>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="gap-1.5 rounded-full">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingBadge ? "Save Changes" : "Create Badge"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={Boolean(deletingBadge)}
        onOpenChange={(open) => !isDeleting && !open && setDeletingBadge(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete badge &ldquo;{deletingBadge?.name}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the badge and unassigns it from any products currently using it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting} className="rounded-full">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete Badge"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
