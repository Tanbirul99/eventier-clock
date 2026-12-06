import { CalendarDays, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  AvailabilityBadge,
  CategoryBadge,
} from "@/components/events/event-badges";
import { getEventAvailability } from "@/lib/events/availability";
import type { EventCardData } from "@/lib/events/queries";
import { formatPrice, formatShortDate, formatTime } from "@/lib/format";
import { isExternalImage } from "@/lib/images";

export function EventCard({
  event,
  eager = false,
}: {
  event: EventCardData;
  /** Load the image eagerly (use for cards visible on first paint). */
  eager?: boolean;
}) {
  // Cards only list upcoming events, so "past" never applies here.
  const availability = getEventAvailability({ ...event, isPast: false });

  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <Image
          src={event.imageUrl}
          alt=""
          unoptimized={isExternalImage(event.imageUrl)}
          fill
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          loading={eager ? "eager" : "lazy"}
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <CategoryBadge
            category={event.category}
            className="bg-background/90 backdrop-blur"
          />
          <AvailabilityBadge availability={availability} />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
          <CalendarDays className="size-4" aria-hidden="true" />
          <time dateTime={event.startsAt.toISOString()}>
            {formatShortDate(event.startsAt)} · {formatTime(event.startsAt)}
          </time>
        </p>
        <h3 className="font-heading text-lg leading-snug font-semibold tracking-tight">
          <Link
            href={`/events/${event.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:rounded-xl after:focus-visible:ring-3 after:focus-visible:ring-ring/50"
          >
            {event.title}
          </Link>
        </h3>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {event.venue}, {event.city}
          </span>
        </p>
        <p className="mt-auto pt-2 text-base font-semibold">
          {formatPrice(event.priceCents)}
        </p>
      </div>
    </article>
  );
}
