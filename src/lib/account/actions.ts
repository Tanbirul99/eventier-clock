"use server";

import { refresh } from "next/cache";

import { getCurrentUser } from "@/lib/auth/session";
import { firstFieldErrors, profileSchema } from "@/lib/auth/validation";
import { db } from "@/lib/db";

export type ProfileFormState = {
  error?: string;
  fieldError?: string;
  success?: string;
  /** Changes on every successful save, so the form can react to it. */
  savedAt?: number;
};

/**
 * Updates the signed-in user's display name. Only the name is read from the
 * form, and only the current user's row is updated (by id from the session).
 */
export async function updateProfileAction(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in again to update your profile." };

  const parsed = profileSchema.safeParse({ name: formData.get("name") ?? "" });
  if (!parsed.success) {
    return { fieldError: firstFieldErrors(parsed.error).name };
  }

  if (parsed.data.name !== user.name) {
    await db.user.update({
      where: { id: user.id },
      data: { name: parsed.data.name },
    });
    // Re-render the page so the greeting and the navbar show the new name.
    refresh();
  }
  return { success: "Your name has been updated.", savedAt: Date.now() };
}
