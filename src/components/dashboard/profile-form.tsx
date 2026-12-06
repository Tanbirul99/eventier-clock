"use client";

import { useActionState } from "react";

import { FormError, FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import {
  type ProfileFormState,
  updateProfileAction,
} from "@/lib/account/actions";

const initialState: ProfileFormState = {};

export function ProfileForm({ name }: { name: string }) {
  const [state, formAction, pending] = useActionState(
    updateProfileAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-3">
      <FormField
        // Remount with the saved value after each successful update.
        key={state.savedAt ?? "initial"}
        name="name"
        label="Display name"
        defaultValue={name}
        autoComplete="name"
        required
        minLength={2}
        maxLength={60}
        error={state.fieldError}
      />
      <FormError message={state.error} />
      {state.success && !pending && (
        <p role="status" className="text-sm text-emerald-700">
          {state.success}
        </p>
      )}
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Saving…" : "Save name"}
      </Button>
    </form>
  );
}
