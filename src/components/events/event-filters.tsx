import Link from "next/link";

import { EventSearchForm } from "@/components/events/event-search-form";
import { CATEGORIES } from "@/lib/events/categories";
import { buildEventsHref, type EventFilters } from "@/lib/events/search-params";
import { cn } from "@/lib/utils";

function CategoryPill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      scroll={false}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors [&_svg]:size-4",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

/** Search box plus category pills. Changing either resets to page 1. */
export function EventFilterBar({ filters }: { filters: EventFilters }) {
  return (
    <div className="flex flex-col gap-4">
      <EventSearchForm
        // Remount when the URL changes so the input shows the current query.
        key={`${filters.q}|${filters.category ?? ""}`}
        defaultQuery={filters.q}
        category={filters.category?.toLowerCase()}
        className="max-w-xl"
      />
      <nav aria-label="Filter by category" className="-mx-4 px-4">
        <ul className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
          <li>
            <CategoryPill
              href={buildEventsHref({ q: filters.q })}
              active={!filters.category}
            >
              All
            </CategoryPill>
          </li>
          {CATEGORIES.map(({ value, label, icon: Icon }) => (
            <li key={value}>
              <CategoryPill
                href={buildEventsHref({ q: filters.q, category: value })}
                active={filters.category === value}
              >
                <Icon aria-hidden="true" />
                {label}
              </CategoryPill>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
