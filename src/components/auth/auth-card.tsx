import { Container } from "@/components/layout/container";
import { Skeleton } from "@/components/ui/skeleton";

/** Centered card shared by the login and register pages. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <Container className="flex justify-center py-12 sm:py-20">
      <div className="w-full max-w-sm">
        <div className="rounded-2xl border bg-card p-6 shadow-xs sm:p-8">
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {footer}
        </p>
      </div>
    </Container>
  );
}

export function AuthCardSkeleton() {
  return (
    <Container className="flex justify-center py-12 sm:py-20">
      <Skeleton className="h-96 w-full max-w-sm rounded-2xl" />
    </Container>
  );
}
