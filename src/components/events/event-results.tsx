import { CalendarX, SearchX } from "lucide-react";
import Link from "next/link";

import { EventGrid } from "@/components/events/event-grid";
import { EventPagination } from "@/components/events/event-pagination";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { getCategory } from "@/lib/events/categories";
import { searchEvents } from "@/lib/events/queries";
import {
  EVENTS_PAGE_SIZE,
  type EventFilters,
} from "@/lib/events/search-params";

function ResultsSummary({
  filters,
  total,
  page,
}: {
  filters: EventFilters;
  total: number;
  page: number;
}) {
  const from = (page - 1) * EVENTS_PAGE_SIZE + 1;
  const to = Math.min(page * EVENTS_PAGE_SIZE, total);
  const category = filters.category ? getCategory(filters.category) : null;

  return (
    <p className="mb-6 text-sm text-muted-foreground" aria-live="polite">
      Showing{" "}
      <span className="font-medium text-foreground">
        {from}–{to}
      </span>{" "}
      of <span className="font-medium text-foreground">{total}</span>{" "}
      {total === 1 ? "event" : "events"}
      {filters.q && (
        <>
          {" "}
          matching{" "}
          <span className="font-medium text-foreground">
            &ldquo;{filters.q}&rdquo;
          </span>
        </>
      )}
      {category && (
        <>
          {" "}
          in{" "}
          <span className="font-medium text-foreground">{category.label}</span>
        </>
      )}
    </p>
  );
}

export async function EventResults({ filters }: { filters: EventFilters }) {
  const { events, total, page, pageCount } = await searchEvents(filters);
  const isFiltered = Boolean(filters.q || filters.category);

  if (total === 0) {
    return isFiltered ? (
      <EmptyState
        icon={SearchX}
        title="No events match your search"
        description="Try a different keyword or category, or clear the filters to see everything coming up."
        action={
          <Link
            href="/events"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Clear filters
          </Link>
        }
      />
    ) : (
      <EmptyState
        icon={CalendarX}
        title="No upcoming events"
        description="There's nothing on the calendar right now. New events are added regularly, so check back soon."
      />
    );
  }

  return (
    <>
      <ResultsSummary filters={filters} total={total} page={page} />
      <EventGrid events={events} eagerCount={3} />
      <EventPagination filters={filters} page={page} pageCount={pageCount} />
    </>
  );
}
