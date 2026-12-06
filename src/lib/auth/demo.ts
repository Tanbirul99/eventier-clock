/**
 * One-click demo accounts for portfolio visitors.
 *
 * The demo accounts are created by the seed with long random passwords that
 * are never stored or shown, so they can't be used on the normal login form.
 * Visitors sign in through the "demo" Auth.js provider instead, which can
 * only ever sign in to these two fixed accounts (see src/auth.ts).
 *
 * - The demo user is enabled by default (set DEMO_USER_LOGIN="false" to turn
 *   it off).
 * - The demo admin can change public events, so it is off unless
 *   DEMO_ADMIN_LOGIN="true" is set explicitly.
 *
 * The ".example" domain is reserved, so these addresses can never belong to a
 * real person.
 */
export const DEMO_ACCOUNTS = {
  user: {
    email: "demo.user@eventier-clock.example",
    name: "Demo User",
    role: "USER",
  },
  admin: {
    email: "demo.admin@eventier-clock.example",
    name: "Demo Admin",
    role: "ADMIN",
  },
} as const;

export type DemoRole = keyof typeof DEMO_ACCOUNTS;

type Env = Record<string, string | undefined>;

export function parseDemoRole(value: unknown): DemoRole | null {
  return value === "user" || value === "admin" ? value : null;
}

export function isDemoLoginEnabled(
  role: DemoRole,
  env: Env = process.env,
): boolean {
  return role === "user"
    ? env.DEMO_USER_LOGIN !== "false"
    : env.DEMO_ADMIN_LOGIN === "true";
}

/** Whether `email` is one of the demo accounts (for UI hints). */
export function isDemoEmail(email: string): boolean {
  return Object.values(DEMO_ACCOUNTS).some((a) => a.email === email);
}
