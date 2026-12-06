import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { authConfig } from "@/auth.config";
import { findDemoUser } from "@/lib/auth/demo-user";
import { loginSchema } from "@/lib/auth/validation";
import { db } from "@/lib/db";

/**
 * A valid bcrypt hash of a random string. Comparing against it when an email
 * isn't registered makes failed logins take the same time either way, so
 * response timing doesn't reveal which emails have accounts.
 */
const DUMMY_PASSWORD_HASH =
  "$2b$12$l9u9knWRI2q8KfB77evhReCfj/5/15Jv7AjIzxj/1kf8tj/dbNOmK";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const user = await db.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            passwordHash: true,
          },
        });

        const valid = await bcrypt.compare(
          password,
          user?.passwordHash ?? DUMMY_PASSWORD_HASH,
        );
        if (!user || !valid) return null;

        // Never pass the password hash on to the session.
        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
    // One-click demo sign-in. It accepts only a role name and can only sign
    // in to the two fixed demo accounts, never to any other user. The checks
    // live here, so posting to /api/auth/callback/demo directly is no
    // different from using the buttons on the login page.
    Credentials({
      id: "demo",
      name: "Demo",
      credentials: { role: { label: "Demo account", type: "text" } },
      authorize(credentials) {
        return findDemoUser(db, credentials?.role);
      },
    }),
  ],
});
