import { Ticket } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

export default function DashboardPage() {
  return (
    <Container className="py-10 sm:py-14">
      {/* The session is request data, so it's read inside Suspense. */}
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </Container>
  );
}

async function DashboardContent() {
  // Server-side check: runs even if the proxy is bypassed.
  const user = await requireUser("/dashboard");

  return (
    <>
      <header className="mb-8 space-y-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">
          Hi, {user.name.split(" ")[0]}
        </h1>
        <p className="text-muted-foreground">
          Manage your account and keep track of your bookings.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <section
          aria-labelledby="account-heading"
          className="h-fit rounded-xl border bg-card p-5"
        >
          <h2 id="account-heading" className="font-heading font-semibold">
            Account
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Name</dt>
              <dd className="font-medium">{user.name}</dd>
            </div>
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

        <section aria-labelledby="bookings-heading">
          <h2
            id="bookings-heading"
            className="mb-4 font-heading text-xl font-semibold"
          >
            My bookings
          </h2>
          <EmptyState
            icon={Ticket}
            title="No bookings yet"
            description="When you book tickets, they'll show up here."
            action={
              <Link href="/events" className={buttonVariants({ size: "lg" })}>
                Browse events
              </Link>
            }
          />
        </section>
      </div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-2 mb-8 h-5 w-80 max-w-full" />
      <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}
