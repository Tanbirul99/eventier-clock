import {
  CalendarCheck,
  CalendarDays,
  CircleDollarSign,
  Plus,
  ShieldCheck,
  Ticket,
  TicketCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { StatCard } from "@/components/admin/stat-card";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminStats } from "@/lib/admin/queries";
import { requireAdmin } from "@/lib/auth/session";
import { formatAmount } from "@/lib/format";

export const metadata: Metadata = {
  title: "Admin",
};

const count = new Intl.NumberFormat("en-US");

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <AdminContent />
    </Suspense>
  );
}

async function AdminContent() {
  // Server-side check against the database role, independent of the proxy
  // and of whether the Admin link is shown in the navbar.
  const admin = await requireAdmin("/admin");
  const stats = await getAdminStats();

  return (
    <>
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            Administrator
          </span>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Admin dashboard
          </h1>
          <p className="text-muted-foreground">
            Signed in as {admin.email}. Manage events and see how bookings are
            going.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link
            href="/admin/events"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            <CalendarDays aria-hidden="true" />
            Manage events
          </Link>
          <Link
            href="/admin/events/new"
            className={buttonVariants({ size: "lg" })}
          >
            <Plus aria-hidden="true" />
            New event
          </Link>
        </div>
      </header>

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          Statistics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard
            icon={CalendarDays}
            label="Total events"
            value={count.format(stats.totalEvents)}
            hint="Drafts, published and cancelled"
          />
          <StatCard
            icon={CalendarCheck}
            label="Published events"
            value={count.format(stats.publishedEvents)}
            hint="Visible to the public"
          />
          <StatCard
            icon={TicketCheck}
            label="Confirmed bookings"
            value={count.format(stats.confirmedBookings)}
            hint="Cancelled bookings excluded"
          />
          <StatCard
            icon={Ticket}
            label="Tickets sold"
            value={count.format(stats.ticketsSold)}
            hint="Across confirmed bookings"
          />
          <StatCard
            icon={CircleDollarSign}
            label="Total booking value"
            value={formatAmount(stats.bookingValueCents)}
            hint="Confirmed bookings, mock payments"
          />
        </div>
      </section>
    </>
  );
}

function AdminSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading admin dashboard">
      <Skeleton className="h-6 w-32 rounded-full" />
      <Skeleton className="mt-3 h-9 w-64" />
      <Skeleton className="mt-2 mb-8 h-5 w-96 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
    </div>
  );
}
