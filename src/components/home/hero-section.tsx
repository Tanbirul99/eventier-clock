import { CalendarDays } from "lucide-react";
import Link from "next/link";

import { EventSearchForm } from "@/components/events/event-search-form";
import { Container } from "@/components/layout/container";
import { buttonVariants } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_50%_-10%,color-mix(in_oklch,var(--color-primary)_14%,transparent),transparent)]"
      />
      <Container className="flex flex-col items-center py-20 text-center sm:py-28">
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
          <CalendarDays className="size-3.5" aria-hidden="true" />
          Concerts, conferences, workshops and more
        </span>
        <h1 className="max-w-3xl font-heading text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          Find your next event and book in seconds
        </h1>
        <p className="mt-6 max-w-xl text-lg text-pretty text-muted-foreground">
          Eventier Clock helps you discover what&apos;s happening around you and
          secure your tickets before they sell out.
        </p>
        <EventSearchForm size="lg" className="mt-10 max-w-xl" />
        <Link
          href="/events"
          className={buttonVariants({
            variant: "link",
            className: "mt-4 text-muted-foreground",
          })}
        >
          Or browse all upcoming events
        </Link>
      </Container>
    </section>
  );
}
