"use client"

import * as React from "react"
import * as SheetPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Built-in Silk-inspired Swipeable Spring Sheet Engine (zero external license, 60fps GPU).
 * - Supports all 4 edges: bottom, top, left, right
 * - Native finger-swipe-to-dismiss with velocity & distance thresholds + rubber-band resistance
 * - Smart inner-scroll detection so scrollable Cart / Menu content never fights swipe-to-close
 * - Live drag-linked backdrop fade and tactile grab handle on bottom/top sheets
 */

const SheetCloseContext = React.createContext<(() => void) | null>(null)

function Sheet({
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Root>) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(Boolean(defaultOpen))
  const isControlled = controlledOpen !== undefined
  const open = isControlled ? controlledOpen : uncontrolledOpen

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next)
      onOpenChange?.(next)
    },
    [isControlled, onOpenChange],
  )

  const closeSheet = React.useCallback(() => {
    handleOpenChange(false)
  }, [handleOpenChange])

  return (
    <SheetCloseContext.Provider value={closeSheet}>
      <SheetPrimitive.Root
        data-slot="sheet"
        open={open}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </SheetCloseContext.Provider>
  )
}

function SheetTrigger({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  style,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      style={style}
      className={cn(
        "fixed inset-0 z-[80] bg-black/45 backdrop-blur-[4px] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        className,
      )}
      {...props}
    />
  )
}

function canScrollInSwipeDirection(
  target: EventTarget | null,
  root: HTMLElement | null,
  side: "top" | "right" | "bottom" | "left",
): boolean {
  let node = target instanceof HTMLElement ? target : null
  while (node && node !== root) {
    const style = window.getComputedStyle(node)
    if (side === "bottom") {
      if (
        (style.overflowY === "auto" || style.overflowY === "scroll") &&
        node.scrollHeight > node.clientHeight &&
        node.scrollTop > 2
      ) {
        return true
      }
    } else if (side === "top") {
      if (
        (style.overflowY === "auto" || style.overflowY === "scroll") &&
        node.scrollHeight > node.clientHeight &&
        node.scrollTop + node.clientHeight < node.scrollHeight - 2
      ) {
        return true
      }
    } else if (side === "right") {
      if (
        (style.overflowX === "auto" || style.overflowX === "scroll") &&
        node.scrollWidth > node.clientWidth &&
        node.scrollLeft > 2
      ) {
        return true
      }
    } else if (side === "left") {
      if (
        (style.overflowX === "auto" || style.overflowX === "scroll") &&
        node.scrollWidth > node.clientWidth &&
        node.scrollLeft + node.clientWidth < node.scrollWidth - 2
      ) {
        return true
      }
    }
    node = node.parentElement
  }
  return false
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = false,
  swipeable = true,
  style,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "top" | "right" | "bottom" | "left"
  showCloseButton?: boolean
  swipeable?: boolean
}) {
  const closeSheet = React.useContext(SheetCloseContext)
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  const overlayRef = React.useRef<HTMLDivElement | null>(null)

  const dragState = React.useRef<{
    active: boolean
    locked: boolean
    startX: number
    startY: number
    startTime: number
    offset: number
  }>({
    active: false,
    locked: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    offset: 0,
  })

  const isVertical = side === "bottom" || side === "top"

  const applyDragTransform = React.useCallback(
    (offset: number, immediate: boolean) => {
      const el = contentRef.current
      if (!el) return
      el.style.transition = immediate
        ? "none"
        : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)"
      if (offset === 0) {
        el.style.transform = ""
      } else {
        el.style.transform = isVertical
          ? `translate3d(0, ${offset}px, 0)`
          : `translate3d(${offset}px, 0, 0)`
      }

      if (overlayRef.current) {
        const size = isVertical
          ? el.offsetHeight || window.innerHeight * 0.7
          : el.offsetWidth || window.innerWidth * 0.8
        const progress = Math.min(1, Math.max(0, Math.abs(offset) / Math.max(180, size)))
        overlayRef.current.style.transition = immediate ? "none" : "opacity 300ms ease"
        overlayRef.current.style.opacity = offset === 0 ? "" : String(Math.max(0.08, 1 - progress))
      }
    },
    [isVertical],
  )

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!swipeable || e.touches.length !== 1) return
    if (canScrollInSwipeDirection(e.target, contentRef.current, side)) return
    const touch = e.touches[0]
    dragState.current = {
      active: true,
      locked: false,
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: performance.now(),
      offset: 0,
    }
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const st = dragState.current
    if (!st.active || e.touches.length !== 1) return
    const touch = e.touches[0]
    const dx = touch.clientX - st.startX
    const dy = touch.clientY - st.startY

    if (!st.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return
      const primary = isVertical ? Math.abs(dy) : Math.abs(dx)
      const cross = isVertical ? Math.abs(dx) : Math.abs(dy)
      if (cross > primary * 1.15) {
        st.active = false
        return
      }
      // Check dismiss direction sign
      const dismissDelta =
        side === "bottom"
          ? dy
          : side === "top"
            ? -dy
            : side === "right"
              ? dx
              : -dx
      if (dismissDelta < 0) {
        // Gentle Silk-like rubber-band resistance in opposite direction
        st.locked = true
      } else {
        st.locked = true
      }
    }

    const rawDelta = isVertical ? dy : dx
    const dismissSign = side === "bottom" || side === "right" ? 1 : -1
    const aligned = rawDelta * dismissSign

    // Rubber-band damping when pulling past the resting edge
    const offset =
      aligned >= 0
        ? aligned * dismissSign
        : -Math.min(28, Math.pow(Math.abs(aligned), 0.65)) * dismissSign

    st.offset = offset
    applyDragTransform(offset, true)
  }

  const handleTouchEnd = () => {
    const st = dragState.current
    if (!st.active) return
    st.active = false

    const dismissSign = side === "bottom" || side === "right" ? 1 : -1
    const dismissDistance = st.offset * dismissSign
    const elapsed = Math.max(16, performance.now() - st.startTime)
    const velocity = (dismissDistance / elapsed) * 1000 // px/s

    if (dismissDistance > 95 || (dismissDistance > 36 && velocity > 480)) {
      applyDragTransform(0, false)
      closeSheet?.()
    } else {
      applyDragTransform(0, false)
    }
  }

  return (
    <SheetPortal>
      <SheetOverlay ref={overlayRef} />
      <SheetPrimitive.Content
        ref={contentRef}
        data-slot="sheet-content"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{ willChange: "transform", ...style }}
        className={cn(
          "bg-background fixed z-[90] flex flex-col gap-4 shadow-2xl outline-none",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=closed]:duration-380 data-[state=open]:duration-500",
          side === "right" &&
            "data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-[86%] max-w-[400px] rounded-l-2xl border-l sm:max-w-sm",
          side === "left" &&
            "data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-[86%] max-w-[400px] rounded-r-2xl border-r sm:max-w-sm",
          side === "top" &&
            "data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 max-h-[88dvh] rounded-b-[24px] border-b",
          side === "bottom" &&
            "data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 max-h-[90dvh] rounded-t-[24px] border-t pb-[env(safe-area-inset-bottom)]",
          className,
        )}
        {...props}
      >
        {side === "bottom" && swipeable && (
          <div
            aria-hidden="true"
            className="mx-auto mt-2.5 -mb-2 h-1.5 w-11 shrink-0 rounded-full bg-foreground/15"
          />
        )}
        {children}
        {side === "top" && swipeable && (
          <div
            aria-hidden="true"
            className="mx-auto -mt-2 mb-2 h-1.5 w-11 shrink-0 rounded-full bg-foreground/15"
          />
        )}
        {showCloseButton && (
          <SheetPrimitive.Close className="ring-offset-background focus:ring-ring data-[state=open]:bg-secondary absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-full opacity-75 transition-opacity hover:bg-muted hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none">
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1.5 p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn("text-foreground font-semibold", className)}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
