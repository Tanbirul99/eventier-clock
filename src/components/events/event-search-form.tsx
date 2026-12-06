import { Search } from "lucide-react";
import Form from "next/form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_QUERY_LENGTH } from "@/lib/events/search-params";
import { cn } from "@/lib/utils";

/**
 * GET form that navigates to /events?q=… (client-side when JS is available,
 * a normal page load otherwise). An active category is kept as a hidden field
 * so searching never clears the category filter.
 */
export function EventSearchForm({
  defaultQuery = "",
  category,
  size = "default",
  className,
}: {
  defaultQuery?: string;
  /** Lowercase category slug to keep while searching. */
  category?: string;
  size?: "default" | "lg";
  className?: string;
}) {
  const large = size === "lg";

  return (
    <Form
      action="/events"
      role="search"
      className={cn("flex w-full gap-2", className)}
    >
      {category && <input type="hidden" name="category" value={category} />}
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <label htmlFor="event-search" className="sr-only">
          Search events
        </label>
        <Input
          id="event-search"
          type="search"
          name="q"
          defaultValue={defaultQuery}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Event, venue or city"
          autoComplete="off"
          className={cn("bg-background pl-9", large ? "h-11" : "h-9")}
        />
      </div>
      <Button type="submit" size="lg" className={large ? "h-11 px-5" : "h-9"}>
        Search
      </Button>
    </Form>
  );
}
