import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminNav, StaticAdminNav } from "@/components/admin/admin-nav";
import { Container } from "@/components/layout/container";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: {
    template: `%s | Admin | ${siteConfig.name}`,
    default: `Admin | ${siteConfig.name}`,
  },
  robots: { index: false },
};

/**
 * Shared admin chrome. It contains no data: each admin page checks the
 * ADMIN role itself (requireAdmin), because layouts don't re-run on every
 * navigation and must not be relied on for access control.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Container className="py-10 sm:py-14">
      <div className="mb-8">
        <Suspense fallback={<StaticAdminNav />}>
          <AdminNav />
        </Suspense>
      </div>
      {children}
    </Container>
  );
}
