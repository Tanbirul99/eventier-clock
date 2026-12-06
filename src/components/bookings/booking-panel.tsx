import { CalendarX, Ticket } from "lucide-react";
import Link from "next/link";

import { BookingForm } from "@/components/bookings/booking-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { loginUrlFor } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { maxTicketsPerBooking } from "@/lib/bookings/rules";
import { getTicketsLeft } from "@/lib/events/availability";
import type { EventDetailsData } from "@/lib/events/queries";

function PanelNotice({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Ticket;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <Icon
          className="mt-0.5 size-5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">{children}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * The booking area of an event page. It reads the session, so it renders
 * inside <Suspense>. What it shows is only a convenience: the booking action
 * checks the user, the event and availability again on the server.
 */
export async function BookingPanel({ event }: { event: EventDetailsData }) {
  if (event.isPast) {
    return (
      <PanelNotice icon={CalendarX} title="Booking closed">
        This event has already taken place.
      </PanelNotice>
    );
  }

  const ticketsLeft = getTicketsLeft(event);
  if (ticketsLeft === 0) {
    return (
      <div className="space-y-4">
        <PanelNotice icon={Ticket} title="Sold out">
          All tickets for this event have been sold.
        </PanelNotice>
        <Button size="lg" className="w-full" disabled>
          Sold out
        </Button>
      </div>
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    const returnTo = `/events/${event.slug}`;
    return (
      <div className="space-y-4">
        <PanelNotice icon={Ticket} title="Log in to book">
          You need an account to book tickets. It only takes a minute.
        </PanelNotice>
        <Link
          href={loginUrlFor(returnTo)}
          className={buttonVariants({ size: "lg", className: "w-full" })}
        >
          Log in to book
        </Link>
        <p className="text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link
            href={`/register?callbackUrl=${encodeURIComponent(returnTo)}`}
            className="font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    );
  }

  return (
    <BookingForm
      eventId={event.id}
      priceCents={event.priceCents}
      maxQuantity={maxTicketsPerBooking(ticketsLeft)}
    />
  );
}

export function BookingPanelSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading booking options"
      className="space-y-4"
    >
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}
