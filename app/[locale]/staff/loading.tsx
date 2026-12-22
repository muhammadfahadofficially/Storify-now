import { Skeleton } from "@/components/ui/skeleton";

export default function StaffSectionLoading() {
  return (
    <div className="space-y-6 p-1 animate-in fade-in-0 duration-150">
      <div className="space-y-2">
        <Skeleton className="h-7 w-44 rounded-xl" />
        <Skeleton className="h-4 w-64 max-w-full rounded-lg" />
      </div>
      <div className="space-y-3 rounded-2xl border border-border/50 bg-background/60 p-4 backdrop-blur-sm">
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
    </div>
  );
}
