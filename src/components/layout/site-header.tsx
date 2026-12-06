import { Suspense } from "react";

import { AuthNav, AuthNavSkeleton } from "@/components/layout/auth-nav";
import { Container } from "@/components/layout/container";
import { Logo } from "@/components/layout/logo";
import { NavLinks, StaticNavLinks } from "@/components/layout/nav-links";
import { siteConfig } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60">
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Logo />
          {/* The current path is request data on some dynamic routes. */}
          <Suspense
            fallback={
              <StaticNavLinks label="Main" items={siteConfig.mainNav} />
            }
          >
            <NavLinks label="Main" items={siteConfig.mainNav} />
          </Suspense>
        </div>
        {/* The session is request data: stream it in, keep the shell static. */}
        <Suspense fallback={<AuthNavSkeleton />}>
          <AuthNav />
        </Suspense>
      </Container>
    </header>
  );
}
