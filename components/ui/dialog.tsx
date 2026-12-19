"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { XIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Built-in Silk-inspired Adaptive Dialog Engine (zero external license, 60fps GPU).
 * - On Mobile (< 640px): Smoothly slides up from the bottom as a swipe-to-dismiss Bottom Sheet
 *   with a tactile grab handle, rounded top corners, and live backdrop fade.
 * - On Desktop (>= 640px): Crisp centered GPU spring modal with zero flash or layout shift.
 */

const DialogCloseContext = React.createContext<(() => void) | null>(null)

function Dialog({
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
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

  const closeDialog = React.useCallback(() => {
    handleOpenChange(false)
  }, [handleOpenChange])

  return (
    <DialogCloseContext.Provider value={closeDialog}>
      <DialogPrimitive.Root
        data-slot="dialog"
        open={open}
        onOpenChange={handleOpenChange}
        {...props}
      />
    </DialogCloseContext.Provider>
  )
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  style,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      style={style}
      className={cn(
        "fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        className,
      )}
      {...props}
    />
  )
}

function canInnerScrollUp(target: EventTarget | null, root: HTMLElement | null): boolean {
  let node = target instanceof HTMLElement ? target : null
  while (node && node !== root) {
    const style = window.getComputedStyle(node)
    if (
      (style.overflowY === "auto" || style.overflowY === "scroll") &&
      node.scrollHeight > node.clientHeight &&
      node.scrollTop > 2
    ) {
      return true
    }
    node = node.parentElement
  }
  return false
}

function DialogContent({
  className,
  children,
  showCloseButton = false,
  style,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
}) {
  const closeDialog = React.useContext(DialogCloseContext)
  const contentRef = React.useRef<HTMLDivElement | null>(null)
  const overlayRef = React.useRef<HTMLDivElement | null>(null)

  const dragState = React.useRef({
    active: false,
    locked: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    offsetY: 0,
  })

  const applyDrag = React.useCallback((offsetY: number, immediate: boolean) => {
    const el = contentRef.current
    if (!el) return
    el.style.transition = immediate
      ? "none"
      : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)"
    el.style.transform = offsetY === 0 ? "" : `translate3d(0, ${offsetY}px, 0)`

    if (overlayRef.current) {
      const h = el.offsetHeight || window.innerHeight * 0.65
      const progress = Math.min(1, Math.max(0, offsetY / Math.max(160, h)))
      overlayRef.current.style.transition = immediate ? "none" : "opacity 300ms ease"
      overlayRef.current.style.opacity = offsetY === 0 ? "" : String(Math.max(0.08, 1 - progress))
    }
  }, [])

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (typeof window === "undefined" || window.innerWidth >= 640) return
    if (e.touches.length !== 1) return
    if (canInnerScrollUp(e.target, contentRef.current)) return
    const touch = e.touches[0]
    dragState.current = {
      active: true,
      locked: false,
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: performance.now(),
      offsetY: 0,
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
      if (Math.abs(dx) > Math.abs(dy) * 1.15) {
        st.active = false
        return
      }
      st.locked = true
    }

    const offsetY =
      dy >= 0 ? dy : -Math.min(22, Math.pow(Math.abs(dy), 0.65))
    st.offsetY = offsetY
    applyDrag(offsetY, true)
  }

  const handleTouchEnd = () => {
    const st = dragState.current
    if (!st.active) return
    st.active = false
    const elapsed = Math.max(16, performance.now() - st.startTime)
    const velocity = (st.offsetY / elapsed) * 1000

    if (st.offsetY > 95 || (st.offsetY > 36 && velocity > 480)) {
      applyDrag(0, false)
      closeDialog?.()
    } else {
      applyDrag(0, false)
    }
  }

  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay ref={overlayRef} />
      <DialogPrimitive.Content
        ref={contentRef}
        data-slot="dialog-content"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{ willChange: "transform", ...style }}
        className={cn(
          "bg-background fixed z-50 grid w-full gap-4 border shadow-2xl outline-none",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "ease-[cubic-bezier(0.22,1,0.36,1)] data-[state=closed]:duration-250 data-[state=open]:duration-350",
          // Mobile (< 640px): Silk-style swipeable Bottom Sheet
          "max-sm:inset-x-0 max-sm:bottom-0 max-sm:top-auto max-sm:left-0 max-sm:max-h-[90dvh] max-sm:translate-x-0 max-sm:translate-y-0 max-sm:overflow-y-auto max-sm:rounded-t-[24px] max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:px-5 max-sm:pt-3 max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]",
          "max-sm:data-[state=closed]:slide-out-to-bottom max-sm:data-[state=open]:slide-in-from-bottom",
          // Desktop (>= 640px): Crisp centered spring modal
          "sm:top-[50%] sm:left-[50%] sm:max-w-lg sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-2xl sm:p-6",
          "sm:data-[state=closed]:fade-out-0 sm:data-[state=open]:fade-in-0 sm:data-[state=closed]:zoom-out-95 sm:data-[state=open]:zoom-in-95",
          className,
        )}
        {...props}
      >
        {/* Tactile Silk grab handle on mobile bottom sheet */}
        <div
          aria-hidden="true"
          className="mx-auto mb-1 h-1.5 w-11 shrink-0 rounded-full bg-foreground/15 sm:hidden"
        />
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-3.5 right-3.5 inline-flex h-8 w-8 items-center justify-center rounded-full opacity-75 transition-opacity hover:bg-muted hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  )
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg leading-none font-semibold", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
}
