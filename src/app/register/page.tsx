import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthCard, AuthCardSkeleton } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/register-form";
import { getSafeRedirect } from "@/lib/auth/redirect";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Sign up to book event tickets and keep track of your bookings.",
};

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <RegisterContent searchParams={searchParams} />
    </Suspense>
  );
}

async function RegisterContent({
  searchParams,
}: Pick<PageProps<"/register">, "searchParams">) {
  const { callbackUrl } = await searchParams;
  const safeCallback = getSafeRedirect(callbackUrl, "");
  const loginHref = safeCallback
    ? `/login?callbackUrl=${encodeURIComponent(safeCallback)}`
    : "/login";

  return (
    <AuthCard
      title="Create your account"
      description="Book tickets in seconds and keep all your bookings in one place."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={loginHref}
            className="font-medium text-primary hover:underline"
          >
            Log in
          </Link>
        </>
      }
    >
      <RegisterForm callbackUrl={safeCallback || undefined} />
    </AuthCard>
  );
}
