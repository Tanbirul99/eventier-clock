import type { Metadata } from "next";
import { Suspense } from "react";

import { EventForm } from "@/components/admin/event-form";
import { EventFormSkeleton } from "@/components/admin/skeletons";
import { createEventAction } from "@/lib/admin/actions";
import type { EventFormValues } from "@/lib/admin/event-form";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "New event",
};

const EMPTY_EVENT: EventFormValues = {
  title: "",
  description: "",
  category: "",
  venue: "",
  city: "",
  startsAt: "",
  priceCents: "",
  capacity: "",
  imageUrl: "",
  isFeatured: false,
};

export default function NewEventPage() {
  return (
    <Suspense fallback={<EventFormSkeleton />}>
      <NewEventContent />
    </Suspense>
  );
}

async function NewEventContent() {
  await requireAdmin("/admin/events/new");
  return (
    <div className="max-w-3xl">
      <header className="mb-8 space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          New event
        </h1>
        <p className="text-muted-foreground">
          New events are saved as drafts. Publish them when they&apos;re ready.
        </p>
      </header>
      <EventForm
        action={createEventAction}
        defaults={EMPTY_EVENT}
        submitLabel="Create draft"
        cancelHref="/admin/events"
      />
    </div>
  );
}
