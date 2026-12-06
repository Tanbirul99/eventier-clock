import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { signOut } from "@/auth";
import { getSafeRedirect, loginUrlFor } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

/**
 * Clears a session cookie that points at an account which no longer exists,
 * then shows the login page. A visitor with a valid account is simply sent on,
 * so this link can't be used to log someone out.
 */
export async function GET(request: NextRequest) {
  const callbackUrl = getSafeRedirect(
    request.nextUrl.searchParams.get("callbackUrl"),
    "",
  );
  if (await getCurrentUser()) redirect(callbackUrl || "/dashboard");

  await signOut({
    redirectTo: callbackUrl ? loginUrlFor(callbackUrl) : "/login",
  });
}
