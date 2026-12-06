import Link from "next/link";

import { Container } from "@/components/layout/container";
import { Logo } from "@/components/layout/logo";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/40">
      <Container className="flex flex-col gap-8 py-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm space-y-3">
          <Logo />
          <p className="text-sm text-muted-foreground">
            {siteConfig.description}
          </p>
        </div>
        <nav aria-label="Footer" className="flex gap-12 text-sm">
          <div className="space-y-3">
            <p className="font-medium">Explore</p>
            <ul className="space-y-2 text-muted-foreground">
              {siteConfig.mainNav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-foreground"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <p className="font-medium">Account</p>
            <ul className="space-y-2 text-muted-foreground">
              {/* The footer stays static (no session lookup), so it only links
                  to the dashboard: guests are sent to log in and come back. */}
              {[siteConfig.accountNav.dashboard].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-foreground"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </Container>
      <div className="border-t">
        <Container className="py-6 text-xs text-muted-foreground">
          {siteConfig.name} is a portfolio project. Payments are simulated and
          no real tickets are sold.
        </Container>
      </div>
    </footer>
  );
}
