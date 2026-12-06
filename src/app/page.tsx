import { Suspense } from "react";

import { EventGridSkeleton } from "@/components/events/event-grid";
import { CategorySection } from "@/components/home/category-section";
import {
  FeaturedEventsSection,
  UpcomingEventsSection,
} from "@/components/home/event-sections";
import { HeroSection } from "@/components/home/hero-section";
import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

function SectionSkeleton({ cards }: { cards: number }) {
  return (
    <Container className="py-16 sm:py-20">
      <Skeleton className="mb-3 h-8 w-56" />
      <Skeleton className="mb-8 h-5 w-80 max-w-full" />
      <EventGridSkeleton count={cards} />
    </Container>
  );
}

// Event data is cached for a few minutes (see src/lib/events/queries.ts), so
// these sections are prerendered and refreshed in the background.
export default function HomePage() {
  return (
    <>
      <HeroSection />
      <Suspense fallback={<SectionSkeleton cards={3} />}>
        <FeaturedEventsSection />
      </Suspense>
      <Suspense fallback={<SectionSkeleton cards={6} />}>
        <UpcomingEventsSection />
      </Suspense>
      <Suspense fallback={null}>
        <CategorySection />
      </Suspense>
    </>
  );
}
