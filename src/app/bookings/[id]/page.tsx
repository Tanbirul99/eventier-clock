import { CalendarDays, CircleCheck, Clock, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BookingStatusBadge } from "@/components/bookings/booking-status-badge";
import { Container } from "@/components/layout/container";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";
import { getBookingForUser } from "@/lib/bookings/queries";
import { formatLongDate, formatPrice, formatTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Your booking",
  robots: { index: false },
};

export default function BookingPage({
  params,
  searchParams,
}: PageProps<"/bookings/[id]">) {
  return (
    <Container className="max-w-2xl py-10 sm:py-14">
      <Suspense fallback={<BookingSkeleton />}>
        <BookingContent params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function BookingContent({
  params,
  searchParams,
}: Pick<PageProps<"/bookings/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const user = await requireUser(`/bookings/${id}`);

  // Only the owner's booking is returned. Anyone else gets the same
  // not-found page as for an id that doesn't exist.
  const booking = await getBookingForUser(id, user.id);
  if (!booking) notFound();

  const { new: justBooked } = await searchParams;
  const { event } = booking;
  const isoDate = event.startsAt.toISOString();

  return (
    <>
      {justBooked === "1" && booking.status === "CONFIRMED" && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
        >
          <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">Booking confirmed</p>
            <p className="text-sm">
              Your tickets are reserved. Keep your booking reference handy.
            </p>
          </div>
        </div>
      )}

      <article className="rounded-2xl border bg-card p-6 shadow-xs sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Booking reference</p>
            <h1 className="mt-1 font-mono text-2xl font-semibold tracking-wider sm:text-3xl">
              {booking.reference}
            </h1>
          </div>
          <BookingStatusBadge status={booking.status} />
        </header>

        <Separator className="my-6" />

        <section aria-labelledby="event-heading" className="space-y-3">
          <h2
            id="event-heading"
            className="font-heading text-xl font-semibold tracking-tight"
          >
            {event.status === "PUBLISHED" ? (
              <Link href={`/events/${event.slug}`} className="hover:underline">
                {event.title}
              </Link>
            ) : (
              event.title
            )}
          </h2>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <CalendarDays
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <time dateTime={isoDate}>{formatLongDate(event.startsAt)}</time>
            </li>
            <li className="flex items-center gap-2">
              <Clock
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <time dateTime={isoDate}>{formatTime(event.startsAt)}</time>
            </li>
            <li className="flex items-center gap-2">
              <MapPin
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              {event.venue}, {event.city}
            </li>
          </ul>
        </section>

        <Separator className="my-6" />

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Tickets</dt>
            <dd className="font-medium tabular-nums">{booking.quantity}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Price per ticket</dt>
            <dd className="font-medium tabular-nums">
              {formatPrice(booking.unitPriceCents)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-t pt-3 text-base">
            <dt className="font-medium">Total booking value</dt>
            <dd className="font-heading text-lg font-semibold tabular-nums">
              {formatPrice(booking.totalPriceCents)}
            </dd>
          </div>
        </dl>

        <p className="mt-6 text-xs text-muted-foreground">
          This is a mock booking for a portfolio project. No payment was taken.
        </p>
      </article>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/events" className={buttonVariants({ size: "lg" })}>
          Browse more events
        </Link>
        {event.status === "PUBLISHED" && (
          <Link
            href={`/events/${event.slug}`}
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Back to event
          </Link>
        )}
      </div>
    </>
  );
}

function BookingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading booking">
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}
