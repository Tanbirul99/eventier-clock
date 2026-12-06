import { ArrowLeft, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { EventForm } from "@/components/admin/event-form";
import { EventFormSkeleton } from "@/components/admin/skeletons";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { updateEventAction } from "@/lib/admin/actions";
import { centsToPriceInput, toDateTimeInput } from "@/lib/admin/event-form";
import { getAdminEvent } from "@/lib/admin/queries";
import { isEditable } from "@/lib/admin/transitions";
import { requireAdmin } from "@/lib/auth/session";
import { isValidId } from "@/lib/bookings/validation";

export const metadata: Metadata = {
  title: "Edit event",
};

export default function EditEventPage({
  params,
}: PageProps<"/admin/events/[id]/edit">) {
  return (
    <Suspense fallback={<EventFormSkeleton />}>
      <EditEventContent params={params} />
    </Suspense>
  );
}

async function EditEventContent({
  params,
}: Pick<PageProps<"/admin/events/[id]/edit">, "params">) {
  const { id } = await params;
  await requireAdmin(`/admin/events/${encodeURIComponent(id)}/edit`);
  if (!isValidId(id)) notFound();

  const event = await getAdminEvent(id);
  if (!event) notFound();
  const backHref = `/admin/events/${event.id}`;

  return (
    <div className="max-w-3xl">
      <Link
        href={backHref}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to event
      </Link>
      <header className="mb-8 space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight break-words">
          Edit {event.title}
        </h1>
        <p className="text-muted-foreground">
          Changes to a published event are visible immediately.
        </p>
      </header>

      {isEditable(event.status) ? (
        <EventForm
          action={updateEventAction}
          eventId={event.id}
          ticketsSold={event.ticketsSold}
          defaults={{
            title: event.title,
            description: event.description,
            category: event.category,
            venue: event.venue,
            city: event.city,
            startsAt: toDateTimeInput(event.startsAt),
            priceCents: centsToPriceInput(event.priceCents),
            capacity: String(event.capacity),
            imageUrl: event.imageUrl,
            isFeatured: event.isFeatured,
          }}
          submitLabel="Save changes"
          cancelHref={backHref}
        />
      ) : (
        <EmptyState
          icon={Lock}
          title="This event can't be edited"
          description="Cancelled events are kept as they were for the booking history."
          action={
            <Link href={backHref} className={buttonVariants({ size: "lg" })}>
              Back to event
            </Link>
          }
        />
      )}
    </div>
  );
}
