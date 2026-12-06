import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";

import {
  DEFAULT_LOGIN_REDIRECT,
  getSafeRedirect,
  loginUrlFor,
} from "@/lib/auth/redirect";

/**
 * Auth.js settings shared by the app and the proxy. It has no database or
 * bcrypt imports, so the proxy can check sessions cheaply on every request.
 * Providers are added in src/auth.ts.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: {
    // Credentials sign-in requires JWT sessions: an encrypted, httpOnly cookie.
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      // `user` is only set at sign-in; copy the fields we need into the token.
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      return session;
    },
    /**
     * Optimistic checks run by the proxy, before a page renders. Pages and
     * server actions check again against the database (src/lib/auth/session.ts),
     * so this is never the only line of defence.
     */
    authorized({ auth, request: { nextUrl } }) {
      const { pathname, search } = nextUrl;
      const user = auth?.user;

      const isAuthPage = pathname === "/login" || pathname === "/register";
      if (isAuthPage) {
        // Already signed in: skip the form and go where they were heading.
        if (!user) return true;
        const target = getSafeRedirect(nextUrl.searchParams.get("callbackUrl"));
        return NextResponse.redirect(new URL(target, nextUrl));
      }

      const needsAdmin =
        pathname === "/admin" || pathname.startsWith("/admin/");
      const needsUser =
        needsAdmin ||
        pathname === "/dashboard" ||
        pathname.startsWith("/dashboard/") ||
        pathname.startsWith("/bookings/");
      if (!needsUser) return true;

      if (!user) {
        return NextResponse.redirect(
          new URL(loginUrlFor(`${pathname}${search}`), nextUrl),
        );
      }
      if (needsAdmin && user.role !== "ADMIN") {
        return NextResponse.redirect(new URL(DEFAULT_LOGIN_REDIRECT, nextUrl));
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
