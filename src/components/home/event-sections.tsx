import { ArrowRight, CalendarX } from "lucide-react";
import Link from "next/link";

import { EventGrid } from "@/components/events/event-grid";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeading } from "@/components/shared/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { getFeaturedEvents, getUpcomingEvents } from "@/lib/events/queries";

/** How many featured events the landing page shows. */
const FEATURED_LIMIT = 3;

const viewAllLink = (
  <Link
    href="/events"
    className={buttonVariants({ variant: "outline", size: "lg" })}
  >
    View all events
    <ArrowRight data-icon="inline-end" aria-hidden="true" />
  </Link>
);

export async function FeaturedEventsSection() {
  const events = await getFeaturedEvents(FEATURED_LIMIT);
  // Nothing featured right now: skip the section rather than show a gap.
  if (events.length === 0) return null;

  return (
    <section aria-labelledby="featured-heading" className="py-16 sm:py-20">
      <Container>
        <SectionHeading
          id="featured-heading"
          title="Featured events"
          description="Hand-picked highlights you won't want to miss."
        />
        <EventGrid events={events} eagerCount={FEATURED_LIMIT} />
      </Container>
    </section>
  );
}

export async function UpcomingEventsSection() {
  // Skip events already shown in the featured section above.
  const featured = await getFeaturedEvents(FEATURED_LIMIT);
  const events = await getUpcomingEvents({
    limit: 6,
    excludeIds: featured.map((event) => event.id),
  });
  // Every upcoming event is already featured: nothing more to show here.
  if (events.length === 0 && featured.length > 0) return null;

  return (
    <section
      aria-labelledby="upcoming-heading"
      className="bg-muted/40 py-16 sm:py-20"
    >
      <Container>
        <SectionHeading
          id="upcoming-heading"
          title="Upcoming events"
          description="The next events on the calendar."
          action={events.length > 0 ? viewAllLink : undefined}
        />
        {events.length > 0 ? (
          <EventGrid events={events} />
        ) : (
          <EmptyState
            icon={CalendarX}
            title="No upcoming events yet"
            description="New events are added regularly. Check back soon."
          />
        )}
      </Container>
    </section>
  );
}
