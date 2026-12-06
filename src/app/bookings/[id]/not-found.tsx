import { TicketX } from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";

/** Shown for unknown bookings and for bookings that belong to someone else. */
export default function BookingNotFound() {
  return (
    <Container className="py-12 sm:py-16">
      <EmptyState
        icon={TicketX}
        title="Booking not found"
        description="We couldn't find this booking in your account. Check the link, or make sure you're logged in with the account you booked with."
        action={
          <Link href="/events" className={buttonVariants({ size: "lg" })}>
            Browse events
          </Link>
        }
      />
    </Container>
  );
}
