import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { buildEventsHref, type EventFilters } from "@/lib/events/search-params";
import { getPageItems } from "@/lib/pagination";
import { cn } from "@/lib/utils";

export function EventPagination({
  filters,
  page,
  pageCount,
}: {
  filters: EventFilters;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) return null;

  const hrefFor = (target: number) =>
    buildEventsHref({ ...filters, page: target });
  const edgeClass = buttonVariants({ variant: "outline", size: "lg" });
  const disabledClass = "pointer-events-none opacity-50";

  return (
    <nav
      aria-label="Pagination"
      className="mt-10 flex items-center justify-center gap-1"
    >
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={edgeClass} rel="prev">
          <ChevronLeft data-icon="inline-start" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
          <span className="sr-only sm:hidden">Previous page</span>
        </Link>
      ) : (
        <span aria-hidden="true" className={cn(edgeClass, disabledClass)}>
          <ChevronLeft data-icon="inline-start" />
          <span className="hidden sm:inline">Previous</span>
        </span>
      )}

      <ul className="flex items-center gap-1">
        {getPageItems(page, pageCount).map((item, index) =>
          item === "ellipsis" ? (
            <li
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="px-2 text-muted-foreground"
            >
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={hrefFor(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={buttonVariants({
                  variant: item === page ? "default" : "ghost",
                  size: "icon-lg",
                })}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ul>

      {page < pageCount ? (
        <Link href={hrefFor(page + 1)} className={edgeClass} rel="next">
          <span className="hidden sm:inline">Next</span>
          <span className="sr-only sm:hidden">Next page</span>
          <ChevronRight data-icon="inline-end" aria-hidden="true" />
        </Link>
      ) : (
        <span aria-hidden="true" className={cn(edgeClass, disabledClass)}>
          <span className="hidden sm:inline">Next</span>
          <ChevronRight data-icon="inline-end" />
        </span>
      )}
    </nav>
  );
}
