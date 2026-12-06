import { badgeVariants } from "@/components/ui/badge";
import type { BookingStatus } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";

const styles: Record<BookingStatus, { label: string; className: string }> = {
  CONFIRMED: {
    label: "Confirmed",
    className: "bg-emerald-100 text-emerald-900",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground",
  },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const style = styles[status];
  return (
    <span className={cn(badgeVariants(), "h-6 px-2.5", style.className)}>
      {style.label}
    </span>
  );
}
