import type { PrismaClient } from "@/generated/prisma/client";
import {
  DEMO_ACCOUNTS,
  isDemoLoginEnabled,
  parseDemoRole,
} from "@/lib/auth/demo";

type Env = Record<string, string | undefined>;

/**
 * The demo account to sign in for a demo login request, or null. It only
 * ever returns one of the two fixed demo accounts, only when that demo is
 * enabled, and only if the stored role matches (so the demo user can never
 * become an admin through a data mistake).
 */
export async function findDemoUser(
  db: PrismaClient,
  roleInput: unknown,
  env: Env = process.env,
) {
  const role = parseDemoRole(roleInput);
  if (!role || !isDemoLoginEnabled(role, env)) return null;

  const account = DEMO_ACCOUNTS[role];
  const user = await db.user.findUnique({
    where: { email: account.email },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!user || user.role !== account.role) return null;
  return user;
}
