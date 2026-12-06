import type { EventCategory } from "@/generated/prisma/enums";
import { badgeVariants } from "@/components/ui/badge";
import { type EventAvailability } from "@/lib/events/availability";
import { getCategory } from "@/lib/events/categories";
import { cn } from "@/lib/utils";

export function CategoryBadge({
  category,
  className,
}: {
  category: EventCategory;
  className?: string;
}) {
  const { label, icon: Icon } = getCategory(category);
  return (
    <span
      className={cn(
        badgeVariants({ variant: "secondary" }),
        "h-6 gap-1.5 px-2.5",
        className,
      )}
    >
      <Icon aria-hidden="true" />
      {label}
    </span>
  );
}

const availabilityStyles: Record<
  Exclude<EventAvailability, "available">,
  { label: string; className: string }
> = {
  past: {
    label: "Past event",
    className: "bg-muted text-muted-foreground",
  },
  "sold-out": {
    label: "Sold out",
    className: "bg-destructive text-white",
  },
  "selling-fast": {
    label: "Selling fast",
    className: "bg-amber-100 text-amber-900",
  },
};

/** Renders nothing for events that are simply available. */
export function AvailabilityBadge({
  availability,
  className,
}: {
  availability: EventAvailability;
  className?: string;
}) {
  if (availability === "available") return null;
  const style = availabilityStyles[availability];
  return (
    <span
      className={cn(badgeVariants(), "h-6 px-2.5", style.className, className)}
    >
      {style.label}
    </span>
  );
}
