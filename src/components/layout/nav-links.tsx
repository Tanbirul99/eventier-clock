"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { NavItem } from "@/config/site";
import { isActiveLink } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function NavLinks({
  items,
  label,
  className,
}: {
  items: NavItem[];
  /** Accessible name for the <nav>, e.g. "Main". */
  label: string;
  className?: string;
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={label}
      className={cn("hidden items-center gap-1 md:flex", className)}
    >
      {items.map((item) => {
        const active = isActiveLink(pathname, item.href);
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
