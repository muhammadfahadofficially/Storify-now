"use client";

import { useRouter } from "@/hooks/use-locale-navigation";
import { useState, useTransition } from "react";
import { Check, Heart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-notification";
import { cn } from "@/lib/utils";

interface VendorFollowLabels {
  follow: string;
  following: string;
  followed: string;
  unfollowed: string;
  loginRequired: string;
  error: string;
}

interface VendorFollowButtonProps {
  slug: string;
  /** Resolved server-side, so the button never flashes the wrong state. */
  initialIsFollowing: boolean;
  isAuthenticated: boolean;
  locale: string;
  labels: VendorFollowLabels;
  className?: string;
}

export function VendorFollowButton({
  slug,
  initialIsFollowing,
  isAuthenticated,
  labels,
  className,
}: VendorFollowButtonProps) {
  const router = useRouter();
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isPending, startTransition] = useTransition();
  const [isSaving, setIsSaving] = useState(false);

  const handleClick = async () => {
    if (!isAuthenticated) {
      window.dispatchEvent(
        new CustomEvent("storify:open-auth-sheet", {
          detail: { mode: "choice" },
        }),
      );
      toast.info(labels.loginRequired);
      return;
    }

    const next = !isFollowing;
    setIsFollowing(next);
    setIsSaving(true);

    try {
      const res = await fetch(`/api/vendors/${slug}/follow`, {
        method: next ? "POST" : "DELETE",
      });
      const json = (await res.json()) as {
        success?: boolean;
        data?: { isFollowing: boolean };
        message?: string;
      };

      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.message || labels.error);
      }

      setIsFollowing(json.data.isFollowing);
      toast.success(next ? labels.followed : labels.unfollowed);

      startTransition(() => router.refresh());
    } catch (error) {
      setIsFollowing(!next);
      toast.error(error instanceof Error ? error.message : labels.error);
    } finally {
      setIsSaving(false);
    }
  };

  const busy = isSaving || isPending;

  return (
    <Button
      type="button"
      variant={isFollowing ? "outline" : "default"}
      onClick={handleClick}
      disabled={busy}
      aria-pressed={isFollowing}
      className={cn(
        "h-10 shrink-0 rounded-full px-5 text-sm font-semibold backdrop-blur-md transition-all active:scale-[0.96]",
        isFollowing
          ? "border-border/70 bg-background/70 text-foreground hover:bg-background/90"
          : "border border-white/20 bg-primary/90 text-primary-foreground shadow-md hover:bg-primary",
        className,
      )}
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : isFollowing ? (
        <Check className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
      )}
      {isFollowing ? labels.following : labels.follow}
    </Button>
  );
}
