import NextAuth from "next-auth";

import { authConfig } from "@/auth.config";

/**
 * Runs before matching requests and applies the `authorized` callback in
 * src/auth.config.ts: logged-out visitors are sent to /login, non-admins are
 * kept out of /admin, and signed-in users skip the login and register pages.
 *
 * This is a fast first check only. Every protected page and server action
 * verifies the user again on the server (src/lib/auth/session.ts).
 */
// A plain named export: Next.js looks for `proxy` by name at build time.
export const proxy = NextAuth(authConfig).auth;

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/bookings/:path*",
    "/login",
    "/register",
  ],
};
