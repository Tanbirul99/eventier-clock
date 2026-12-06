import { CalendarX2 } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";

export default function AdminEventNotFound() {
  return (
    <EmptyState
      icon={CalendarX2}
      title="Event not found"
      description="This event doesn't exist or has been deleted."
      action={
        <Link href="/admin/events" className={buttonVariants({ size: "lg" })}>
          Back to events
        </Link>
      }
    />
  );
}
