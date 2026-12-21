"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type SectionTabId = "overview" | "product-details" | "description" | "reviews";

/**
 * Vertical Exclusive Accordion for Product Page Sections (Storify v3.3.11):
 * - Vertically stacked: Overview, Product Details, Description, Reviews.
 * - Clean `+` button on the right (rotates smoothly into `×` when open).
 * - ALL closed by default (`active = null`).
 * - Opening any item automatically closes the previously open one, and positions
 *   its section content right beneath the tapped row with zero divider lines.
 */
export function ProductSectionTabs({
  sectionTargets,
}: {
  sectionTargets: { specifications: boolean; reviews: boolean };
}) {
  // All 4 closed by default
  const [active, setActive] = useState<SectionTabId | null>(null);
  const homeRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const originalParentsRef = useRef<
    Map<HTMLElement, { parent: Node; nextSibling: Node | null }>
  >(new Map());

  const sectionTabs: { id: SectionTabId; label: string }[] = [
    { id: "overview", label: "Overview" },
    ...(sectionTargets.specifications
      ? [{ id: "product-details" as const, label: "Product Details" }]
      : []),
    { id: "description", label: "Description" },
    ...(sectionTargets.reviews
      ? [{ id: "reviews" as const, label: "Reviews" }]
      : []),
  ];

  const rememberAndMove = useCallback(
    (el: HTMLElement | null | undefined, targetSlot: HTMLDivElement | null) => {
      if (!el || !targetSlot) return;
      if (!originalParentsRef.current.has(el) && el.parentNode) {
        originalParentsRef.current.set(el, {
          parent: el.parentNode,
          nextSibling: el.nextSibling,
        });
      }
      if (el.parentNode !== targetSlot) {
        targetSlot.appendChild(el);
      }
    },
    [],
  );

  const applyAccordionState = useCallback(
    (openId: SectionTabId | null) => {
      const page = homeRef.current?.closest("section");
      const overviewEl = page?.querySelector<HTMLElement>('[data-section="overview"]');
      const detailsEl = page?.querySelector<HTMLElement>('[data-section="product-details"]');
      const inlineSpecEl = page?.querySelector<HTMLElement>('[data-section="specifications"]');
      const descEl = page?.querySelector<HTMLElement>('[data-section="description"]');
      const specSectionEl = document.getElementById("specifications");
      const revEl = document.getElementById("reviews");

      const setShown = (el: HTMLElement | null | undefined, show: boolean) => {
        if (!el) return;
        el.classList.remove("hidden");
        el.style.display = show ? "" : "none";
        el.setAttribute("aria-hidden", show ? "false" : "true");
      };

      // Move active section content directly under its accordion row
      if (openId === "overview") {
        rememberAndMove(overviewEl, slotRefs.current["overview"]);
      } else if (openId === "product-details") {
        rememberAndMove(detailsEl, slotRefs.current["product-details"]);
        rememberAndMove(specSectionEl, slotRefs.current["product-details"]);
      } else if (openId === "description") {
        rememberAndMove(descEl, slotRefs.current["description"]);
      } else if (openId === "reviews") {
        rememberAndMove(revEl, slotRefs.current["reviews"]);
      }

      setShown(overviewEl, openId === "overview");
      setShown(detailsEl, openId === "product-details");
      setShown(inlineSpecEl, openId === "product-details");
      setShown(specSectionEl, openId === "product-details");
      setShown(descEl, openId === "description");
      setShown(revEl, openId === "reviews");
    },
    [rememberAndMove],
  );

  useEffect(() => {
    applyAccordionState(active);
  }, [active, applyAccordionState]);

  // Restore any moved DOM nodes cleanly on unmount
  useEffect(() => {
    const savedMap = originalParentsRef.current;
    return () => {
      savedMap.forEach(({ parent, nextSibling }, el) => {
        try {
          el.style.display = "";
          el.removeAttribute("aria-hidden");
          if (nextSibling && nextSibling.parentNode === parent) {
            parent.insertBefore(el, nextSibling);
          } else {
            parent.appendChild(el);
          }
        } catch {
          // Ignore if parent already unmounted
        }
      });
      savedMap.clear();
    };
  }, []);

  // Only open automatically if user explicitly tapped a #reviews / #specifications anchor link
  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === "#reviews" && sectionTargets.reviews) {
        setActive("reviews");
      } else if (
        window.location.hash === "#specifications" &&
        sectionTargets.specifications
      ) {
        setActive("product-details");
      } else if (window.location.hash === "#description") {
        setActive("description");
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [sectionTargets.reviews, sectionTargets.specifications]);

  const toggleSection = (id: SectionTabId) => {
    setActive((prev) => (prev === id ? null : id));
  };

  return (
    <div ref={homeRef} className="mb-2 flex w-full flex-col gap-2 border-0">
      {sectionTabs.map(({ id, label }) => {
        const isOpen = active === id;
        return (
          <div
            key={id}
            className="w-full overflow-hidden rounded-2xl border-0 bg-foreground/[0.04] transition-colors dark:bg-white/[0.05]"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggleSection(id)}
              className="flex w-full items-center justify-between gap-3 border-0 px-4 py-3 text-left text-[14px] font-semibold tracking-tight text-foreground transition-colors active:opacity-80"
            >
              <span>{label}</span>
              <span
                className={cn(
                  "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isOpen
                    ? "rotate-45 bg-primary text-primary-foreground"
                    : "bg-foreground/[0.07] text-foreground/80 dark:bg-white/[0.1]",
                )}
                aria-hidden="true"
              >
                <Plus className="h-4 w-4" strokeWidth={2.4} />
              </span>
            </button>

            <div
              ref={(el) => {
                slotRefs.current[id] = el;
              }}
              className={cn(
                "border-0 px-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                isOpen ? "pb-4 pt-1 opacity-100" : "max-h-0 overflow-hidden py-0 opacity-0",
              )}
            />
          </div>
        );
      })}
    </div>
  );
}
