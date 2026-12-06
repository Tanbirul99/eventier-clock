import Link from "next/link";

import { MobileNav } from "@/components/layout/mobile-nav";
import { NavLinks } from "@/components/layout/nav-links";
import { UserMenu, type NavUser } from "@/components/layout/user-menu";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { accountLinksFor, siteConfig } from "@/config/site";
import { getCurrentUser } from "@/lib/auth/session";

/**
 * Session-aware part of the header. It reads the session cookie, so it must
 * render inside <Suspense>. Guests cost no database query; for signed-in
 * users the role comes from the database (the same per-request lookup that
 * protected pages use), so the links match what the user can actually open.
 *
 * Which links are shown is a UI convenience only: /dashboard and /admin are
 * protected on the server (proxy + page checks against the database role).
 */
export async function AuthNav() {
  const current = await getCurrentUser();

  // Only display fields are passed to client components.
  const user: NavUser | null = current
    ? {
        name: current.name,
        email: current.email,
        isAdmin: current.role === "ADMIN",
      }
    : null;

  return (
    <>
      {user ? (
        <div className="hidden items-center gap-2 md:flex">
          <NavLinks
            label="Account"
            items={accountLinksFor(user.isAdmin ? "ADMIN" : "USER")}
          />
          <UserMenu user={user} />
        </div>
      ) : (
        <GuestLinks />
      )}
      <MobileNav user={user} />
    </>
  );
}

function GuestLinks() {
  const { login, register } = siteConfig.authNav;
  return (
    <div className="hidden items-center gap-2 md:flex">
      <Link
        href={login.href}
        className={buttonVariants({ variant: "ghost", size: "lg" })}
      >
        {login.title}
      </Link>
      <Link href={register.href} className={buttonVariants({ size: "lg" })}>
        {register.title}
      </Link>
    </div>
  );
}

export function AuthNavSkeleton() {
  return (
    <div aria-hidden="true" className="flex items-center gap-2">
      <Skeleton className="hidden h-9 w-40 md:block" />
      <Skeleton className="size-8 md:hidden" />
    </div>
  );
}
