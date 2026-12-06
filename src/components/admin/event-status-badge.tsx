import { badgeVariants } from "@/components/ui/badge";
import type { EventStatus } from "@/generated/prisma/enums";
import { EVENT_STATUS_LABELS } from "@/lib/admin/filters";
import { cn } from "@/lib/utils";

const styles: Record<EventStatus, string> = {
  DRAFT: "bg-amber-100 text-amber-900",
  PUBLISHED: "bg-emerald-100 text-emerald-900",
  CANCELLED: "bg-muted text-muted-foreground",
};

export function EventStatusBadge({ status }: { status: EventStatus }) {
  return (
    <span className={cn(badgeVariants(), "h-6 px-2.5", styles[status])}>
      {EVENT_STATUS_LABELS[status]}
    </span>
  );
}
