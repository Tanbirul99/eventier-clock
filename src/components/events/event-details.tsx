import { CalendarDays, Clock, MapPin, Ticket } from "lucide-react";
import Image from "next/image";

import {
  AvailabilityBadge,
  CategoryBadge,
} from "@/components/events/event-badges";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type EventAvailability,
  getEventAvailability,
  getTicketsLeft,
} from "@/lib/events/availability";
import type { EventDetailsData } from "@/lib/events/queries";
import { formatLongDate, formatPrice, formatTime } from "@/lib/format";
import { isExternalImage } from "@/lib/images";

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof CalendarDays;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </dt>
        <dd className="mt-0.5 font-medium">{children}</dd>
      </div>
    </div>
  );
}

const availabilityMessage: Record<EventAvailability, string> = {
  past: "This event has already taken place.",
  "sold-out": "All tickets for this event have been sold.",
  "selling-fast": "Only a few tickets are left. Don't miss out.",
  available: "Tickets are available for this event.",
};

export function EventDetails({
  event,
  booking,
}: {
  event: EventDetailsData;
  /** The booking panel. Without it, a short availability message is shown. */
  booking?: React.ReactNode;
}) {
  const availability = getEventAvailability(event);
  const ticketsLeft = getTicketsLeft(event);
  const isoDate = event.startsAt.toISOString();

  return (
    <article className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0">
        <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border bg-muted">
          <Image
            src={event.imageUrl}
            alt=""
            unoptimized={isExternalImage(event.imageUrl)}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            loading="eager"
            className="object-cover"
          />
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <CategoryBadge category={event.category} />
          <AvailabilityBadge availability={availability} />
        </div>
        <h1 className="mt-4 font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {event.title}
        </h1>
        <p className="mt-3 flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          {event.venue}, {event.city}
        </p>
        <section aria-labelledby="about-heading" className="mt-10">
          <h2
            id="about-heading"
            className="font-heading text-xl font-semibold tracking-tight"
          >
            About this event
          </h2>
          <p className="mt-3 leading-7 whitespace-pre-line text-muted-foreground">
            {event.description}
          </p>
        </section>
      </div>

      <aside aria-label="Event information" className="lg:pt-0">
        <div className="rounded-2xl border bg-card p-6 shadow-xs lg:sticky lg:top-24">
          <p className="text-sm text-muted-foreground">Price per ticket</p>
          <p className="mt-1 font-heading text-3xl font-semibold">
            {formatPrice(event.priceCents)}
          </p>
          <Separator className="my-6" />
          <dl className="space-y-5">
            <DetailRow icon={CalendarDays} label="Date">
              <time dateTime={isoDate}>{formatLongDate(event.startsAt)}</time>
            </DetailRow>
            <DetailRow icon={Clock} label="Time">
              <time dateTime={isoDate}>{formatTime(event.startsAt)}</time>
            </DetailRow>
            <DetailRow icon={MapPin} label="Venue">
              {event.venue}
              <span className="block font-normal text-muted-foreground">
                {event.city}
              </span>
            </DetailRow>
            <DetailRow icon={Ticket} label="Available tickets">
              {availability === "past" ? (
                <span className="text-muted-foreground">Event ended</span>
              ) : (
                <>
                  {ticketsLeft.toLocaleString("en-US")}{" "}
                  <span className="font-normal text-muted-foreground">
                    of {event.capacity.toLocaleString("en-US")} left
                  </span>
                </>
              )}
            </DetailRow>
          </dl>
          <Separator className="my-6" />
          {booking ?? (
            <p
              className={
                availability === "available"
                  ? "text-sm text-muted-foreground"
                  : "text-sm font-medium"
              }
            >
              {availabilityMessage[availability]}
            </p>
          )}
        </div>
      </aside>
    </article>
  );
}

export function EventDetailsSkeleton() {
  return (
    <div
      className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]"
      aria-busy="true"
      aria-label="Loading event"
    >
      <div>
        <Skeleton className="aspect-[16/9] rounded-2xl" />
        <Skeleton className="mt-8 h-6 w-24 rounded-full" />
        <Skeleton className="mt-4 h-10 w-3/4" />
        <Skeleton className="mt-3 h-5 w-1/2" />
        <Skeleton className="mt-10 h-6 w-40" />
        <Skeleton className="mt-3 h-20 w-full" />
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}
