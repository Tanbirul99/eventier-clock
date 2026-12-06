import "server-only";

import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/auth";
import type { Role } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import {
  DEFAULT_LOGIN_REDIRECT,
  loginUrlFor,
  staleSessionUrlFor,
} from "@/lib/auth/redirect";

/**
 * Data access layer for authentication. Every protected page and server
 * action goes through these helpers, so access rules are enforced on the
 * server no matter what the UI shows or what the proxy let through.
 */

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

/** The decoded session cookie (not checked against the database). */
const getSession = cache(async () => {
  // Auth.js uses crypto and the current time while decoding the session.
  // With Cache Components that must happen at request time, never in the
  // prerendered shell; io() suspends during prerendering and is a no-op
  // during a request.
  await io();
  return auth();
});

/**
 * The signed-in user, freshly loaded from the database (so a deleted account
 * or a changed role takes effect immediately), or null. Cached per request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) return null;

  return db.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true },
  });
});

/** For pages: the signed-in user, or a redirect to log in and come back. */
export async function requireUser(returnTo: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user) return user;

  // A valid cookie for an account that no longer exists: the proxy would
  // send the login page straight back here, so clear the cookie first.
  const session = await getSession();
  redirect(
    session?.user ? staleSessionUrlFor(returnTo) : loginUrlFor(returnTo),
  );
}

/** For pages: an admin user. Logged-out visitors log in; others go to their dashboard. */
export async function requireAdmin(returnTo: string): Promise<CurrentUser> {
  const user = await requireUser(returnTo);
  if (user.role !== "ADMIN") redirect(DEFAULT_LOGIN_REDIRECT);
  return user;
}

export class AuthorizationError extends Error {
  constructor(message = "You are not allowed to do that.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/** For server actions and route handlers: throws unless the caller is an admin. */
export async function assertAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") throw new AuthorizationError();
  return user;
}
