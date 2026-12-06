import type { Metadata } from "next";
import { Suspense } from "react";

import { EventFilterBar } from "@/components/events/event-filters";
import { EventGridSkeleton } from "@/components/events/event-grid";
import { EventResults } from "@/components/events/event-results";
import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";
import {
  buildEventsHref,
  EVENTS_PAGE_SIZE,
  parseEventFilters,
} from "@/lib/events/search-params";

export const metadata: Metadata = {
  title: "Browse events",
  description:
    "Search upcoming concerts, conferences, workshops and more, and filter by category.",
};

export default function EventsPage({ searchParams }: PageProps<"/events">) {
  return (
    <Container className="py-10 sm:py-14">
      <header className="mb-8 space-y-2">
        <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
          Browse events
        </h1>
        <p className="text-muted-foreground">
          Find something to do, from live music to hands-on workshops.
        </p>
      </header>
      {/* searchParams are request data, so they're read inside Suspense. */}
      <Suspense fallback={<EventsBrowserSkeleton />}>
        <EventsBrowser searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function EventsBrowser({
  searchParams,
}: Pick<PageProps<"/events">, "searchParams">) {
  const filters = parseEventFilters(await searchParams);

  return (
    <>
      <EventFilterBar filters={filters} />
      <div className="mt-8">
        {/* A new key per URL shows the skeleton while new results load. */}
        <Suspense key={buildEventsHref(filters)} fallback={<ResultsSkeleton />}>
          <EventResults filters={filters} />
        </Suspense>
      </div>
    </>
  );
}

function ResultsSkeleton() {
  return (
    <>
      <Skeleton className="mb-6 h-5 w-48" />
      <EventGridSkeleton count={EVENTS_PAGE_SIZE} />
    </>
  );
}

function EventsBrowserSkeleton() {
  return (
    <>
      <div className="flex max-w-xl gap-2">
        <Skeleton className="h-9 flex-1" />
        <Skeleton className="h-9 w-20" />
      </div>
      <div className="mt-4 flex gap-2 overflow-hidden">
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} className="h-9 w-24 shrink-0 rounded-full" />
        ))}
      </div>
      <div className="mt-8">
        <ResultsSkeleton />
      </div>
    </>
  );
}
