import { CalendarX } from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";

export default function EventNotFound() {
  return (
    <Container className="py-12 sm:py-16">
      <EmptyState
        icon={CalendarX}
        title="Event not found"
        description="This event doesn't exist or is no longer available. It may have been removed or not published yet."
        action={
          <Link href="/events" className={buttonVariants({ size: "lg" })}>
            Browse upcoming events
          </Link>
        }
      />
    </Container>
  );
}
