import { CalendarDays, Ticket } from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/layout/container";
import { buttonVariants } from "@/components/ui/button";

// Temporary home page for Phase 1. The full landing page
// (featured and upcoming events) is built in Phase 2.
export default function HomePage() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_50%_-10%,color-mix(in_oklch,var(--color-primary)_14%,transparent),transparent)]"
      />
      <Container className="flex flex-col items-center py-24 text-center sm:py-32">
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
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link href="/events" className={buttonVariants({ size: "lg" })}>
            <Ticket data-icon="inline-start" aria-hidden="true" />
            Browse events
          </Link>
          <Link
            href="/register"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Create an account
          </Link>
        </div>
      </Container>
    </section>
  );
}
