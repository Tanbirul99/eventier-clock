"use client";

import { useActionState } from "react";

import { FormError, FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { type AuthFormState, registerAction } from "@/lib/auth/actions";
import type { RegisterInput } from "@/lib/auth/validation";

const initialState: AuthFormState<RegisterInput> = {};

export function RegisterForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, formAction, pending] = useActionState(
    registerAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {callbackUrl && (
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
      )}
      <FormError message={state.error} />
      <FormField
        name="name"
        label="Full name"
        autoComplete="name"
        required
        maxLength={60}
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name}
      />
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 8 characters, including a letter and a number."
        error={state.fieldErrors?.password}
      />
      <Button
        type="submit"
        size="lg"
        className="h-10 w-full"
        disabled={pending}
      >
        {pending ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
