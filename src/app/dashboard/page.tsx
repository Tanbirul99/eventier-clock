import { CircleCheck, History, Ticket, TicketCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { BookingCard } from "@/components/dashboard/booking-card";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";
import {
  DASHBOARD_TAB_LABELS,
  DASHBOARD_TABS,
  type DashboardTab,
  groupBookings,
  parseDashboardTab,
} from "@/lib/bookings/dashboard";
import { getUserBookings } from "@/lib/bookings/queries";
import { BOOKING_REFERENCE_PATTERN } from "@/lib/bookings/reference";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

const emptyStates: Record<
  DashboardTab,
  { icon: typeof Ticket; title: string; description: string }
> = {
  upcoming: {
    icon: Ticket,
    title: "No upcoming bookings",
    description: "Find something you'd enjoy and book your tickets in seconds.",
  },
  past: {
    icon: TicketCheck,
    title: "No past bookings yet",
    description: "Events you've booked will appear here once they've started.",
  },
  history: {
    icon: History,
    title: "No bookings yet",
    description:
      "Every booking you make, including cancelled ones, shows up here.",
  },
};

export default function DashboardPage({
  searchParams,
}: PageProps<"/dashboard">) {
  return (
    <Container className="py-10 sm:py-14">
      {/* The session and bookings are request data, read inside Suspense. */}
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function DashboardContent({
  searchParams,
}: Pick<PageProps<"/dashboard">, "searchParams">) {
  // Server-side check: runs even if the proxy is bypassed.
  const user = await requireUser("/dashboard");
  const params = await searchParams;
  const tab = parseDashboardTab(params.tab);

  // Only this user's bookings are ever loaded.
  const bookings = await getUserBookings(user.id);
  const now = new Date();
  const groups = groupBookings(bookings, now);
  const visible = groups[tab];

  // Success message after a cancellation (shown only for the user's own,
  // actually cancelled booking).
  const cancelledParam = params.cancelled;
  const cancelled =
    typeof cancelledParam === "string" &&
    BOOKING_REFERENCE_PATTERN.test(cancelledParam)
      ? bookings.find(
          (b) => b.reference === cancelledParam && b.status === "CANCELLED",
        )
      : undefined;

  const empty = emptyStates[tab];

  return (
    <>
      <header className="mb-8 space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Hi, {user.name.split(" ")[0]}
        </h1>
        <p className="text-muted-foreground">
          Manage your bookings and account details.
        </p>
      </header>

      {cancelled && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
        >
          <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-medium">Booking cancelled</p>
            <p className="text-sm">
              Booking {cancelled.reference} for {cancelled.event.title} was
              cancelled and{" "}
              {cancelled.quantity === 1
                ? "1 ticket was"
                : `${cancelled.quantity} tickets were`}{" "}
              released.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-labelledby="bookings-heading" className="min-w-0">
          <h2 id="bookings-heading" className="sr-only">
            My bookings
          </h2>
          <nav
            aria-label="Booking sections"
            className="mb-6 flex gap-1 overflow-x-auto rounded-lg bg-muted p-1"
          >
            {DASHBOARD_TABS.map((key) => {
              const active = key === tab;
              return (
                <Link
                  key={key}
                  href={`/dashboard?tab=${key}`}
                  aria-current={active ? "page" : undefined}
                  scroll={false}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
                    active && "bg-background text-foreground shadow-xs",
                  )}
                >
                  {DASHBOARD_TAB_LABELS[key]}
                  <span className="rounded-full bg-foreground/5 px-1.5 text-xs tabular-nums">
                    {groups[key].length}
                  </span>
                </Link>
              );
            })}
          </nav>

          {visible.length === 0 ? (
            <EmptyState
              icon={empty.icon}
              title={empty.title}
              description={empty.description}
              action={
                <Link href="/events" className={buttonVariants({ size: "lg" })}>
                  Browse events
                </Link>
              }
            />
          ) : (
            <ul className="space-y-4">
              {visible.map((booking, index) => (
                <li key={booking.id}>
                  <BookingCard
                    booking={booking}
                    tab={tab}
                    now={now}
                    eager={index === 0}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-6">
          <section
            aria-labelledby="account-heading"
            className="rounded-xl border bg-card p-5"
          >
            <h2 id="account-heading" className="font-heading font-semibold">
              Account
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium break-all">{user.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Account type</dt>
                <dd className="font-medium">
                  {user.role === "ADMIN" ? "Administrator" : "Member"}
                </dd>
              </div>
            </dl>
          </section>
          <section
            aria-labelledby="profile-heading"
            className="rounded-xl border bg-card p-5"
          >
            <h2
              id="profile-heading"
              className="mb-4 font-heading font-semibold"
            >
              Profile
            </h2>
            <ProfileForm name={user.name} />
          </section>
        </aside>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-2 mb-8 h-5 w-80 max-w-full" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-4">
          <Skeleton className="h-11 rounded-lg" />
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
