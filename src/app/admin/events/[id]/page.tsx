import { ArrowLeft, ExternalLink, Pencil, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BookingsTable } from "@/components/admin/bookings-table";
import { EventActions } from "@/components/admin/event-actions";
import { EventStatusBadge } from "@/components/admin/event-status-badge";
import { SuccessNotice } from "@/components/admin/notice";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ADMIN_BOOKINGS_LIMIT,
  type AdminEventDetails,
  getAdminEvent,
  getEventBookings,
} from "@/lib/admin/queries";
import { availableActions, isEditable } from "@/lib/admin/transitions";
import { requireAdmin } from "@/lib/auth/session";
import { isValidId } from "@/lib/bookings/validation";
import { getCategory } from "@/lib/events/categories";
import {
  formatAmount,
  formatLongDate,
  formatPrice,
  formatTime,
} from "@/lib/format";

export const metadata: Metadata = {
  title: "Manage event",
};

const count = new Intl.NumberFormat("en-US");

const SAVED_MESSAGES: Record<string, string> = {
  created: "Draft created. Review it, then publish it when it's ready.",
  updated: "Changes saved.",
};

export default function AdminEventPage({
  params,
  searchParams,
}: PageProps<"/admin/events/[id]">) {
  return (
    <Suspense fallback={<EventSkeleton />}>
      <EventContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EventContent({
  params,
  searchParams,
}: Pick<PageProps<"/admin/events/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  await requireAdmin(`/admin/events/${encodeURIComponent(id)}`);
  if (!isValidId(id)) notFound();

  const [event, bookings, query] = await Promise.all([
    getAdminEvent(id),
    getEventBookings(id),
    searchParams,
  ]);
  if (!event) notFound();

  // The "draft created" note is only relevant until the draft is published.
  const savedKey =
    query.saved === "created" && event.status !== "DRAFT" ? null : query.saved;
  const saved =
    typeof savedKey === "string" ? SAVED_MESSAGES[savedKey] : undefined;

  return (
    <>
      <Link
        href="/admin/events"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All events
      </Link>

      {saved && (
        <div className="mb-6">
          <SuccessNotice>{saved}</SuccessNotice>
        </div>
      )}

      <header className="mb-8 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <EventStatusBadge status={event.status} />
          {event.isFeatured && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
              <Star className="size-3.5 fill-current" aria-hidden="true" />
              Featured
            </span>
          )}
        </div>
        <h1 className="font-heading text-3xl font-semibold tracking-tight break-words">
          {event.title}
        </h1>
        <StatusHint event={event} />
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="sales-heading">
            <h2 id="sales-heading" className="sr-only">
              Sales
            </h2>
            <dl className="grid gap-4 sm:grid-cols-3">
              <Stat
                label="Confirmed bookings"
                value={count.format(event.confirmedBookings)}
              />
              <Stat
                label="Tickets sold"
                value={`${count.format(event.ticketsSold)} / ${count.format(event.capacity)}`}
              />
              <Stat
                label="Booking value"
                value={formatAmount(event.bookingValueCents)}
              />
            </dl>
          </section>

          <section
            aria-labelledby="details-heading"
            className="rounded-xl border p-5"
          >
            <h2
              id="details-heading"
              className="mb-4 font-heading text-lg font-semibold"
            >
              Details
            </h2>
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <Detail label="Date">
                {formatLongDate(event.startsAt)} at {formatTime(event.startsAt)}
              </Detail>
              <Detail label="Category">
                {getCategory(event.category).label}
              </Detail>
              <Detail label="Venue">{event.venue}</Detail>
              <Detail label="City">{event.city}</Detail>
              <Detail label="Ticket price">
                {formatPrice(event.priceCents)}
              </Detail>
              <Detail label="Capacity">{count.format(event.capacity)}</Detail>
              <Detail label="Slug">
                <code className="text-xs break-all">{event.slug}</code>
              </Detail>
              <Detail label="Image">
                <span className="text-xs break-all">{event.imageUrl}</span>
              </Detail>
            </dl>
            <div className="mt-4 border-t pt-4 text-sm">
              <p className="font-medium text-muted-foreground">Description</p>
              <p className="mt-1 whitespace-pre-line">{event.description}</p>
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:row-span-2">
          <div className="space-y-4 rounded-xl border p-5">
            <h2 className="font-heading text-lg font-semibold">Manage</h2>
            {isEditable(event.status) && (
              <Link
                href={`/admin/events/${event.id}/edit`}
                className={buttonVariants({
                  variant: "outline",
                  className: "w-full",
                })}
              >
                <Pencil aria-hidden="true" />
                Edit details
              </Link>
            )}
            {event.status === "PUBLISHED" && (
              <Link
                href={`/events/${event.slug}`}
                className={buttonVariants({
                  variant: "ghost",
                  className: "w-full",
                })}
              >
                <ExternalLink aria-hidden="true" />
                View public page
              </Link>
            )}
            <EventActions
              eventId={event.id}
              actions={availableActions(event.status, event.startsAt)}
              isFeatured={event.isFeatured}
              canFeature={event.status !== "CANCELLED"}
              canDelete={event.totalBookings === 0}
              confirmedBookings={event.confirmedBookings}
            />
            {event.totalBookings > 0 && (
              <p className="text-xs text-muted-foreground">
                Events with bookings can&apos;t be deleted, so booking history
                is kept. Cancel the event instead.
              </p>
            )}
          </div>
        </aside>

        <section
          aria-labelledby="bookings-heading"
          className="min-w-0 space-y-3"
        >
          <div>
            <h2
              id="bookings-heading"
              className="font-heading text-lg font-semibold"
            >
              Bookings
            </h2>
            <p className="text-sm text-muted-foreground">
              {event.totalBookings === 1
                ? "1 booking"
                : `${count.format(event.totalBookings)} bookings`}{" "}
              including cancelled ones. Bookings are read-only for admins.
              {event.totalBookings > ADMIN_BOOKINGS_LIMIT &&
                ` Showing the newest ${ADMIN_BOOKINGS_LIMIT}.`}
            </p>
          </div>
          <BookingsTable bookings={bookings} />
        </section>
      </div>
    </>
  );
}

function StatusHint({ event }: { event: AdminEventDetails }) {
  const text = {
    DRAFT: "Draft: hidden from the public and not bookable until published.",
    PUBLISHED: "Published: visible to everyone and open for booking.",
    CANCELLED:
      "Cancelled: hidden from the public and not bookable. Cancelled events can't be edited or published again.",
  }[event.status];
  return <p className="text-muted-foreground">{text}</p>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-heading text-2xl font-semibold tabular-nums">
        {value}
      </dd>
    </div>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  );
}

function EventSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading event">
      <Skeleton className="mb-6 h-5 w-24" />
      <Skeleton className="h-6 w-24 rounded-full" />
      <Skeleton className="mt-3 h-9 w-96 max-w-full" />
      <Skeleton className="mt-2 mb-8 h-5 w-80 max-w-full" />
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}
