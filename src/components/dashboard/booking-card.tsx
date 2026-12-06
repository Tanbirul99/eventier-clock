import { CalendarDays, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { BookingStatusBadge } from "@/components/bookings/booking-status-badge";
import { CancelBookingButton } from "@/components/dashboard/cancel-booking-button";
import { buttonVariants } from "@/components/ui/button";
import { canCancelBooking } from "@/lib/bookings/cancel";
import type { DashboardTab } from "@/lib/bookings/dashboard";
import type { BookingDetails } from "@/lib/bookings/queries";
import { formatLongDate, formatPrice, formatTime } from "@/lib/format";
import { isExternalImage } from "@/lib/images";

function Detail({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium tabular-nums">{children}</dd>
    </div>
  );
}

/** One booking: a stacked card on mobile, a row with the image on the left on larger screens. */
export function BookingCard({
  booking,
  tab,
  now,
  eager = false,
}: {
  booking: BookingDetails;
  tab: DashboardTab;
  now: Date;
  /** Load the image eagerly (the first card is visible on first paint). */
  eager?: boolean;
}) {
  const { event } = booking;
  const isoDate = event.startsAt.toISOString();
  const hasStarted = event.startsAt <= now;
  const cancellable = canCancelBooking(booking, now);

  return (
    <article className="overflow-hidden rounded-xl border bg-card sm:flex">
      <div className="relative aspect-[16/9] shrink-0 bg-muted sm:aspect-auto sm:w-44 lg:w-52">
        <Image
          src={event.imageUrl}
          alt=""
          unoptimized={isExternalImage(event.imageUrl)}
          fill
          loading={eager ? "eager" : "lazy"}
          sizes="(min-width: 1024px) 13rem, (min-width: 640px) 11rem, 100vw"
          className="object-cover"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h3 className="font-heading text-lg leading-snug font-semibold">
              {event.status === "PUBLISHED" ? (
                <Link
                  href={`/events/${event.slug}`}
                  className="hover:underline"
                >
                  {event.title}
                </Link>
              ) : (
                event.title
              )}
            </h3>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
              <time dateTime={isoDate}>
                {formatLongDate(event.startsAt)} · {formatTime(event.startsAt)}
              </time>
            </p>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              {event.venue}, {event.city}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hasStarted && booking.status === "CONFIRMED" && (
              <span className="text-xs font-medium text-muted-foreground">
                Event ended
              </span>
            )}
            <BookingStatusBadge status={booking.status} />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm xl:grid-cols-4">
          <Detail label="Reference">
            <span className="font-mono tracking-wide whitespace-nowrap">
              {booking.reference}
            </span>
          </Detail>
          <Detail label="Tickets">{booking.quantity}</Detail>
          <Detail label="Price per ticket">
            {formatPrice(booking.unitPriceCents)}
          </Detail>
          <Detail label="Total booking value">
            {formatPrice(booking.totalPriceCents)}
          </Detail>
        </dl>

        <div className="flex flex-wrap items-start gap-2">
          <Link
            href={`/bookings/${booking.id}`}
            className={buttonVariants({ variant: "secondary" })}
          >
            View booking
          </Link>
          {cancellable && (
            <CancelBookingButton
              bookingId={booking.id}
              quantity={booking.quantity}
              tab={tab}
            />
          )}
        </div>
      </div>
    </article>
  );
}
