"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { NavItem } from "@/config/site";
import { isActiveLink } from "@/lib/nav";
import { cn } from "@/lib/utils";

type NavLinksProps = {
  items: NavItem[];
  /** Accessible name for the <nav>, e.g. "Main". */
  label: string;
  className?: string;
};

function NavLinksList({
  items,
  label,
  className,
  pathname,
}: NavLinksProps & { pathname: string | null }) {
  return (
    <nav
      aria-label={label}
      className={cn("hidden items-center gap-1 md:flex", className)}
    >
      {items.map((item) => {
        const active = pathname !== null && isActiveLink(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              active && "text-foreground",
            )}
          >
            {item.title}
          </Link>
        );
      })}
    </nav>
  );
}

/** Navigation links that highlight the current page. */
export function NavLinks(props: NavLinksProps) {
  const pathname = usePathname();
  return <NavLinksList {...props} pathname={pathname} />;
}

/**
 * The same links without the current-page highlight. Used as the Suspense
 * fallback on routes where the URL is only known at request time (such as
 * /bookings/[id]), so the links are still in the prerendered page.
 */
export function StaticNavLinks(props: NavLinksProps) {
  return <NavLinksList {...props} pathname={null} />;
}
