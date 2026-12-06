import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard, AuthCardSkeleton } from "@/components/auth/auth-card";
import { DemoLogin } from "@/components/auth/demo-login";
import { LoginForm } from "@/components/auth/login-form";
import { type DemoRole, isDemoLoginEnabled } from "@/lib/auth/demo";
import { getSafeRedirect } from "@/lib/auth/redirect";

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to book tickets and manage your bookings.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}

async function LoginContent({
  searchParams,
}: Pick<PageProps<"/login">, "searchParams">) {
  const { callbackUrl } = await searchParams;
  // Only same-site paths survive; anything else falls back to the default.
  const safeCallback = getSafeRedirect(callbackUrl, "");
  const demoRoles = (["user", "admin"] as const).filter((role: DemoRole) =>
    isDemoLoginEnabled(role),
  );
  const registerHref = safeCallback
    ? `/register?callbackUrl=${encodeURIComponent(safeCallback)}`
    : "/register";

  return (
    <AuthCard
      title="Welcome back"
      description="Log in to your Eventier Clock account."
      footer={
        <>
          New here?{" "}
          <Link
            href={registerHref}
            className="font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm callbackUrl={safeCallback || undefined} />
      <DemoLogin roles={demoRoles} callbackUrl={safeCallback || undefined} />
    </AuthCard>
  );
}
