import Link from "next/link";

import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/shared/section-heading";
import { CATEGORIES } from "@/lib/events/categories";
import { getUpcomingCategoryCounts } from "@/lib/events/queries";
import { buildEventsHref } from "@/lib/events/search-params";

export async function CategorySection() {
  const counts = await getUpcomingCategoryCounts();

  return (
    <section aria-labelledby="categories-heading" className="py-16 sm:py-20">
      <Container>
        <SectionHeading
          id="categories-heading"
          title="Browse by category"
          description="Jump straight to the kind of event you love."
        />
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map(({ value, label, icon: Icon }) => {
            const count = counts[value];
            return (
              <li key={value}>
                <Link
                  href={buildEventsHref({ category: value })}
                  className="group flex h-full flex-col items-center gap-3 rounded-xl border bg-card p-5 text-center transition-colors hover:border-primary/40 hover:bg-primary/5"
                >
                  <span className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-medium">{label}</span>
                  <span className="text-xs text-muted-foreground">
                    {count === 1 ? "1 event" : `${count} events`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
