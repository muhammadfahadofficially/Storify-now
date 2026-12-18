"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Search } from "lucide-react";
import { useRouter } from "@/hooks/use-locale-navigation";
import { cn } from "@/lib/utils";

interface MobileHeaderSearchPillProps {
  locale: string;
  placeholders: string[];
  className?: string;
}

const DEFAULT_PLACEHOLDERS = [
  "Search products...",
  "Search trending deals...",
  "Search brands & categories...",
];

/**
 * Compact inline search bar with smooth auto-typing placeholder text.
 * Lives inside the mobile header's left rounded glass pill beside the logo.
 */
export function MobileHeaderSearchPill({
  locale,
  placeholders,
  className,
}: MobileHeaderSearchPillProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);

  const items =
    placeholders.length > 0 ? placeholders : DEFAULT_PLACEHOLDERS;

  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const activePhrase = items[phraseIdx % items.length] ?? DEFAULT_PLACEHOLDERS[0];

  useEffect(() => {
    // Pause typing loop while the shopper is typing or focused
    if (focused || query.length > 0 || items.length === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setCharIdx(activePhrase.length);
      return;
    }

    let delay = deleting ? 36 : 65;
    if (!deleting && charIdx === activePhrase.length) {
      delay = 1600;
    } else if (deleting && charIdx === 0) {
      delay = 280;
    }

    const timer = window.setTimeout(() => {
      if (!deleting) {
        if (charIdx < activePhrase.length) {
          setCharIdx((c) => c + 1);
        } else {
          setDeleting(true);
        }
      } else {
        if (charIdx > 0) {
          setCharIdx((c) => c - 1);
        } else {
          setDeleting(false);
          setPhraseIdx((i) => (i + 1) % items.length);
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [activePhrase, charIdx, deleting, focused, items.length, query.length]);

  const animatedPlaceholder =
    focused || query.length > 0
      ? items[0] ?? "Search..."
      : activePhrase.slice(0, charIdx) || "\u00A0";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push(`/${locale}/products`);
      return;
    }
    router.push(`/${locale}/products?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      role="search"
      className={cn("flex min-w-0 flex-1 items-center gap-1.5", className)}
    >
      <Search
        className="h-3.5 w-3.5 shrink-0 text-foreground/60"
        aria-hidden="true"
      />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={animatedPlaceholder}
        aria-label="Search store"
        className="w-full min-w-0 bg-transparent text-[11px] font-medium leading-none text-foreground placeholder:text-foreground/55 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
    </form>
  );
}
