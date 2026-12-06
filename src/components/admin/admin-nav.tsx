"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Overview", exact: true },
  { href: "/admin/events", label: "Events", exact: false },
] as const;

function AdminNavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin" className="flex gap-1 border-b">
      {ITEMS.map((item) => {
        const active =
          pathname !== null &&
          (item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              active && "border-primary text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Admin section tabs, highlighting the current page. */
export function AdminNav() {
  return <AdminNavList pathname={usePathname()} />;
}

/** Same tabs without the highlight, for the prerendered Suspense fallback. */
export function StaticAdminNav() {
  return <AdminNavList pathname={null} />;
}
