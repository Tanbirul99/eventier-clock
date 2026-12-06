import Link from "next/link";

import { Container } from "@/components/layout/container";
import { Logo } from "@/components/layout/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NavLinks } from "@/components/layout/nav-links";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

export function SiteHeader() {
  const { login, register } = siteConfig.authNav;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60">
      <Container className="flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Logo />
          <NavLinks />
        </div>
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
        <MobileNav />
      </Container>
    </header>
  );
}
