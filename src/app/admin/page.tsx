import { CalendarPlus, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false },
};

export default function AdminPage() {
  return (
    <Container className="py-10 sm:py-14">
      <Suspense fallback={<AdminSkeleton />}>
        <AdminContent />
      </Suspense>
    </Container>
  );
}

async function AdminContent() {
  // Server-side check against the database role, independent of the proxy
  // and of whether the Admin link is shown in the navbar.
  const admin = await requireAdmin("/admin");

  return (
    <>
      <header className="mb-8 flex flex-col gap-2">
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
      </header>
      <EmptyState
        icon={CalendarPlus}
        title="Event management"
        description="Tools for creating, editing and publishing events will appear here."
      />
    </>
  );
}

function AdminSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading admin dashboard">
      <Skeleton className="h-6 w-32 rounded-full" />
      <Skeleton className="mt-3 h-9 w-64" />
      <Skeleton className="mt-2 mb-8 h-5 w-96 max-w-full" />
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}
