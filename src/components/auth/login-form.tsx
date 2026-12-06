"use client";

import { useActionState } from "react";

import { FormError, FormField } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { type AuthFormState, loginAction } from "@/lib/auth/actions";
import type { LoginInput } from "@/lib/auth/validation";

const initialState: AuthFormState<LoginInput> = {};

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {callbackUrl && (
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
      )}
      <FormError message={state.error} />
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
        autoComplete="current-password"
        required
        error={state.fieldErrors?.password}
      />
      <Button
        type="submit"
        size="lg"
        className="h-10 w-full"
        disabled={pending}
      >
        {pending ? "Logging in…" : "Log in"}
      </Button>
    </form>
  );
}
