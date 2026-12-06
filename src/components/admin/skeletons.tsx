import { Skeleton } from "@/components/ui/skeleton";

export function EventFormSkeleton() {
  return (
    <div className="max-w-3xl" aria-busy="true" aria-label="Loading form">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-2 mb-8 h-5 w-80 max-w-full" />
      <div className="space-y-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
