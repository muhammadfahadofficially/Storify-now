"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast-notification";

interface BackInStockFormProps {
  productKey: string;
  variantId?: string;
  locale: string;
  signedInEmail?: string;
}

export function BackInStockForm({
  productKey,
  variantId,
  locale,
  signedInEmail,
}: BackInStockFormProps) {
  const [email, setEmail] = useState(signedInEmail ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (signedInEmail && !email) {
      setEmail(signedInEmail);
    }
  }, [signedInEmail, email]);

  // Reset confirmation if the shopper switches to a different out-of-stock variant
  useEffect(() => {
    setSubscribed(false);
    setErrorMsg(null);
  }, [variantId, productKey]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = (signedInEmail || email).trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch(
        `/api/products/${encodeURIComponent(productKey)}/stock-notify`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: trimmed,
            variantId: variantId || undefined,
            locale,
          }),
        },
      );
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        const msg =
          (typeof json?.error === "string" && json.error) ||
          (typeof json?.message === "string" && json.message) ||
          "Could not save your notification request.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      const data = json.data as { subscribed?: boolean; reason?: string; message?: string };
      if (data?.reason === "in_stock") {
        toast.info("This item is back in stock — refresh to add it to your cart.");
        return;
      }

      setSubscribed(true);
      toast.success("Subscription saved");
    } catch {
      const msg = "Network error while saving your request. Please try again.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (subscribed) {
    return (
      <div
        role="status"
        className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-900 dark:text-emerald-100"
      >
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
        <p>
          Subscription saved. We&apos;ll email you once this item is available again.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-border/70 bg-card/60 px-3 py-2.5 backdrop-blur-sm">
      <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
        <Bell className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
        <span>Subscribe to get notified when available</span>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <Input
          type="email"
          required
          value={signedInEmail ? signedInEmail : email}
          readOnly={Boolean(signedInEmail)}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          autoComplete="email"
          aria-label="Email address for back-in-stock notification"
          className="h-9 flex-1 rounded-full bg-background/80 px-3.5 text-xs"
        />
        <Button
          type="submit"
          size="sm"
          disabled={submitting}
          className="h-9 shrink-0 rounded-full px-4 text-xs font-semibold active:scale-[0.98]"
        >
          {submitting ? (
            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          ) : (
            <Bell className="mr-1.5 h-3.5 w-3.5" />
          )}
          Notify Me
        </Button>
      </form>
      {errorMsg ? (
        <p role="alert" className="text-[11px] font-medium text-destructive">
          {errorMsg}
        </p>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          One-time restock alert only. Unsubscribe any time from the email.
        </p>
      )}
    </div>
  );
}
