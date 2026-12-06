import { z } from "zod";

/** bcrypt only uses the first 72 bytes of a password. */
const BCRYPT_MAX_BYTES = 72;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .max(254, "Email address is too long.")
  .pipe(z.email("Enter a valid email address."));

export const loginSchema = z.object({
  email,
  // Login only checks presence: rules for new passwords live in registerSchema.
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(200, "Password is too long."),
});

/** Display name, used at registration and in the profile form. */
export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters.")
  .max(60, "Name must be 60 characters or fewer.");

export const registerSchema = z
  .object({
    name: nameSchema,
    email,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .refine(
        (value) => new TextEncoder().encode(value).length <= BCRYPT_MAX_BYTES,
        "Password is too long.",
      )
      .refine(
        (value) => /[A-Za-z]/.test(value) && /\d/.test(value),
        "Password must include at least one letter and one number.",
      ),
  })
  // Unknown fields (for example a sneaky "role") are rejected outright.
  .strict();

/** Profile updates: only the display name can be changed. */
export const profileSchema = z.object({ name: nameSchema }).strict();

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

/** First error message per field, ready to show next to form inputs. */
export function firstFieldErrors<T>(error: z.ZodError<T>): FieldErrors<T> {
  const errors: FieldErrors<T> = {};
  for (const issue of error.issues) {
    const field = issue.path[0] as keyof T | undefined;
    if (field !== undefined && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}
