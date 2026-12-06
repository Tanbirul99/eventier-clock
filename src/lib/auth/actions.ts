"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";

import { signIn, signOut } from "@/auth";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { isDemoLoginEnabled, parseDemoRole } from "@/lib/auth/demo";
import { getSafeRedirect } from "@/lib/auth/redirect";
import {
  type FieldErrors,
  firstFieldErrors,
  type LoginInput,
  loginSchema,
  type RegisterInput,
  registerSchema,
} from "@/lib/auth/validation";

const BCRYPT_ROUNDS = 12;

export type AuthFormState<T> = {
  /** A message for the whole form, e.g. wrong email or password. */
  error?: string;
  fieldErrors?: FieldErrors<T>;
  /** Submitted values to refill the form (never the password). */
  values?: Partial<Record<keyof T, string>>;
};

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/**
 * Signs in with Auth.js. On success this throws Next.js' redirect, which must
 * be allowed to propagate; only Auth.js errors are turned into messages.
 */
async function signInAndRedirect(
  email: string,
  password: string,
  redirectTo: string,
): Promise<string | undefined> {
  try {
    await signIn("credentials", { email, password, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) {
      return error.type === "CredentialsSignin"
        ? "Incorrect email or password."
        : "We couldn't sign you in. Please try again.";
    }
    throw error;
  }
}

export async function loginAction(
  _previous: AuthFormState<LoginInput>,
  formData: FormData,
): Promise<AuthFormState<LoginInput>> {
  const values = { email: text(formData, "email") };
  const parsed = loginSchema.safeParse({
    email: values.email,
    password: text(formData, "password"),
  });
  if (!parsed.success) {
    return { fieldErrors: firstFieldErrors(parsed.error), values };
  }

  const redirectTo = getSafeRedirect(formData.get("callbackUrl"));
  const error = await signInAndRedirect(
    parsed.data.email,
    parsed.data.password,
    redirectTo,
  );
  return { error, values };
}

export async function registerAction(
  _previous: AuthFormState<RegisterInput>,
  formData: FormData,
): Promise<AuthFormState<RegisterInput>> {
  const values = {
    name: text(formData, "name"),
    email: text(formData, "email"),
  };
  // Only these three fields are read, so extra form fields (such as a forged
  // "role") are ignored. New accounts always get the default USER role.
  const parsed = registerSchema.safeParse({
    ...values,
    password: text(formData, "password"),
  });
  if (!parsed.success) {
    return { fieldErrors: firstFieldErrors(parsed.error), values };
  }

  const { name, email, password } = parsed.data;
  const emailTaken = {
    fieldErrors: { email: "An account with this email already exists." },
    values,
  };

  const existing = await db.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) return emailTaken;

  try {
    await db.user.create({
      data: {
        name,
        email,
        passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
      },
      select: { id: true },
    });
  } catch (error) {
    // Two sign-ups with the same email at the same moment: the unique index wins.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return emailTaken;
    }
    throw error;
  }

  const redirectTo = getSafeRedirect(formData.get("callbackUrl"));
  const error = await signInAndRedirect(email, password, redirectTo);
  return {
    error: error && "Your account was created. Please log in.",
    values,
  };
}

export type DemoLoginState = { error?: string };

/**
 * Signs in to a demo account (see src/lib/auth/demo.ts). The demo provider
 * re-checks everything, this only gives friendlier messages.
 */
export async function demoLoginAction(
  _previous: DemoLoginState,
  formData: FormData,
): Promise<DemoLoginState> {
  const role = parseDemoRole(formData.get("role"));
  if (!role || !isDemoLoginEnabled(role)) {
    return { error: "This demo account isn't available right now." };
  }

  const redirectTo =
    role === "admin"
      ? "/admin"
      : getSafeRedirect(formData.get("callbackUrl"), "/dashboard");
  try {
    await signIn("demo", { role, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error:
          "The demo account isn't set up yet. Run the seed script to create it.",
      };
    }
    throw error;
  }
  return {};
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
