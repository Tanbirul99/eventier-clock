import { cn } from "@/lib/utils";

export function SectionHeading({
  id,
  title,
  description,
  action,
  className,
}: {
  /** Id for the heading, so a section can use aria-labelledby. */
  id?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="space-y-1.5">
        <h2
          id={id}
          className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          {title}
        </h2>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
