import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  BookingPanel,
  BookingPanelSkeleton,
} from "@/components/bookings/booking-panel";
import {
  EventDetails,
  EventDetailsSkeleton,
} from "@/components/events/event-details";
import { Container } from "@/components/layout/container";
import {
  getPublicEventBySlug,
  getUpcomingEventSlugs,
} from "@/lib/events/queries";

/** Slugs are lowercase words joined by hyphens, e.g. "midnight-jazz-sessions". */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Looks up a public event, rejecting malformed slugs without a query. */
async function findEvent(slug: string) {
  if (slug.length > 120 || !SLUG_PATTERN.test(slug)) return null;
  return getPublicEventBySlug(slug);
}

// Prerender upcoming events at build time. Other published slugs (such as
// past events) render on first visit and are then cached.
export async function generateStaticParams() {
  const slugs = await getUpcomingEventSlugs();
  // Cache Components needs at least one entry to validate the route.
  if (slugs.length === 0) return [{ slug: "__placeholder__" }];
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/events/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const event = await findEvent(slug);
  if (!event) return { title: "Event not found" };

  return {
    title: event.title,
    description: event.description.slice(0, 160),
    // The share image comes from app/opengraph-image.tsx: social sites don't
    // render the SVG cover images.
    openGraph: {
      type: "website",
      title: event.title,
      description: event.description.slice(0, 160),
      images: [{ url: "/opengraph-image", width: 1200, height: 630 }],
    },
  };
}

export default function EventPage({ params }: PageProps<"/events/[slug]">) {
  return (
    <Container className="py-8 sm:py-12">
      <Link
        href="/events"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All events
      </Link>
      <Suspense fallback={<EventDetailsSkeleton />}>
        <EventContent params={params} />
      </Suspense>
    </Container>
  );
}

async function EventContent({
  params,
}: Pick<PageProps<"/events/[slug]">, "params">) {
  const { slug } = await params;
  const event = await findEvent(slug);
  // Unknown, draft and cancelled events all show the not-found page.
  if (!event) notFound();

  return (
    <EventDetails
      event={event}
      booking={
        // The panel depends on who is signed in, so it streams in separately
        // while the rest of the (cached) event page shows immediately.
        <Suspense fallback={<BookingPanelSkeleton />}>
          <BookingPanel event={event} />
        </Suspense>
      }
    />
  );
}
