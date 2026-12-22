import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      // Smooth glassy shimmer sweep across the entire site (Storify v3.4.1)
      className={cn(
        "storify-skeleton-shimmer relative overflow-hidden rounded-xl border border-white/25 bg-foreground/[0.06] backdrop-blur-sm dark:border-white/10 dark:bg-white/[0.06]",
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton }
