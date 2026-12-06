import { CalendarX2, Plus, Search, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EventStatusBadge } from "@/components/admin/event-status-badge";
import { SuccessNotice } from "@/components/admin/notice";
import { EmptyState } from "@/components/shared/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ADMIN_STATUS_OPTIONS,
  type AdminEventFilters,
  parseAdminEventFilters,
} from "@/lib/admin/filters";
import {
  ADMIN_EVENTS_LIMIT,
  type AdminEventRow,
  getAdminEvents,
} from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/session";
import { formatAmount, formatShortDate, formatTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Events",
};

const count = new Intl.NumberFormat("en-US");

export default function AdminEventsPage({
  searchParams,
}: PageProps<"/admin/events">) {
  return (
    <Suspense fallback={<EventsSkeleton />}>
      <EventsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function EventsContent({
  searchParams,
}: Pick<PageProps<"/admin/events">, "searchParams">) {
  await requireAdmin("/admin/events");
  const params = await searchParams;
  const filters = parseAdminEventFilters(params);
  const { events, total } = await getAdminEvents(filters);
  const filtered = filters.q !== "" || filters.status !== null;

  return (
    <>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Events
          </h1>
          <p className="text-muted-foreground">
            Create, edit and publish events. Only published events are public
            and bookable.
          </p>
        </div>
        <Link
          href="/admin/events/new"
          className={buttonVariants({ size: "lg" })}
        >
          <Plus aria-hidden="true" />
          New event
        </Link>
      </header>

      {params.deleted === "1" && (
        <div className="mb-6">
          <SuccessNotice>Event deleted.</SuccessNotice>
        </div>
      )}

      <FilterForm filters={filters} />

      <p className="mt-6 mb-3 text-sm text-muted-foreground" aria-live="polite">
        {total === 1 ? "1 event" : `${count.format(total)} events`}
        {filtered && (total === 1 ? " matches" : " match")}
        {filtered && " your filters"}
        {total > events.length &&
          ` (showing the first ${ADMIN_EVENTS_LIMIT}; refine your search to see others)`}
      </p>

      {events.length === 0 ? (
        <EmptyState
          icon={CalendarX2}
          title={filtered ? "No matching events" : "No events yet"}
          description={
            filtered
              ? "Try a different search or status."
              : "Create your first event to get started."
          }
          action={
            filtered ? (
              <Link
                href="/admin/events"
                className={buttonVariants({ variant: "outline" })}
              >
                Clear filters
              </Link>
            ) : undefined
          }
        />
      ) : (
        <EventsTable events={events} />
      )}
    </>
  );
}

function FilterForm({ filters }: { filters: AdminEventFilters }) {
  return (
    <form
      action="/admin/events"
      method="get"
      role="search"
      className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-end"
    >
      <div className="flex-1 space-y-1.5">
        <label htmlFor="admin-q" className="text-sm font-medium">
          Search by title
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="admin-q"
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="e.g. Jazz night"
            maxLength={100}
            className="h-10 pl-9"
          />
        </div>
      </div>
      <div className="space-y-1.5 sm:w-48">
        <label htmlFor="admin-status" className="text-sm font-medium">
          Status
        </label>
        <select
          id="admin-status"
          name="status"
          defaultValue={filters.status?.toLowerCase() ?? ""}
          className="h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">All statuses</option>
          {ADMIN_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value.toLowerCase()}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="lg" className="h-10">
          Apply
        </Button>
        {(filters.q || filters.status) && (
          <Link
            href="/admin/events"
            className={buttonVariants({
              variant: "ghost",
              size: "lg",
              className: "h-10",
            })}
          >
            Reset
          </Link>
        )}
      </div>
    </form>
  );
}

function EventsTable({ events }: { events: AdminEventRow[] }) {
  return (
    <div className="relative overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[46rem] text-sm">
        <thead className="bg-muted/50 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Event
            </th>
            <th scope="col" className="px-4 py-3">
              Date
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Sold / capacity
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Booking value
            </th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {events.map((event) => (
            <tr key={event.id} className="align-middle">
              <td className="max-w-xs px-4 py-3">
                <Link
                  href={`/admin/events/${event.id}`}
                  className="font-medium hover:underline"
                >
                  {event.title}
                </Link>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {event.city}
                  {event.isFeatured && (
                    <span className="inline-flex items-center gap-0.5 text-amber-700">
                      <Star
                        className="size-3 fill-current"
                        aria-hidden="true"
                      />
                      Featured
                    </span>
                  )}
                </p>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {formatShortDate(event.startsAt)}
                <span className="block text-xs text-muted-foreground">
                  {formatTime(event.startsAt)}
                </span>
              </td>
              <td className="px-4 py-3">
                <EventStatusBadge status={event.status} />
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                {count.format(event.ticketsSold)} /{" "}
                {count.format(event.capacity)}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                {formatAmount(event.bookingValueCents)}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <Link
                  href={`/admin/events/${event.id}`}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  Manage
                  <span className="sr-only">: {event.title}</span>
                </Link>
                {event.status !== "CANCELLED" && (
                  <Link
                    href={`/admin/events/${event.id}/edit`}
                    className={buttonVariants({ variant: "ghost", size: "sm" })}
                  >
                    Edit
                    <span className="sr-only">: {event.title}</span>
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EventsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading events">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="mt-2 mb-6 h-5 w-96 max-w-full" />
      <Skeleton className="h-24 rounded-xl" />
      <Skeleton className="mt-6 h-80 rounded-xl" />
    </div>
  );
}
