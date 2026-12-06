import { EventCard } from "@/components/events/event-card";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventCardData } from "@/lib/events/queries";
import { cn } from "@/lib/utils";

const gridClassName = "grid gap-6 sm:grid-cols-2 lg:grid-cols-3";

export function EventGrid({
  events,
  className,
  eagerCount = 0,
}: {
  events: EventCardData[];
  className?: string;
  /** How many leading cards load their image eagerly. */
  eagerCount?: number;
}) {
  return (
    <ul className={cn(gridClassName, className)}>
      {events.map((event, index) => (
        <li key={event.id} className="flex">
          <EventCard event={event} eager={index < eagerCount} />
        </li>
      ))}
    </ul>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="mt-2 h-5 w-16" />
      </div>
    </div>
  );
}

export function EventGridSkeleton({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn(gridClassName, className)}
      aria-busy="true"
      aria-label="Loading events"
    >
      {Array.from({ length: count }, (_, index) => (
        <EventCardSkeleton key={index} />
      ))}
    </div>
  );
}
