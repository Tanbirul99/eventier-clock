"use client";

import { LoaderCircle, ShieldCheck, UserRound } from "lucide-react";
import { useActionState } from "react";

import { FormError } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { type DemoLoginState, demoLoginAction } from "@/lib/auth/actions";
import type { DemoRole } from "@/lib/auth/demo";

const initialState: DemoLoginState = {};

/** One-click sign-in to the shared demo accounts, for portfolio visitors. */
export function DemoLogin({
  roles,
  callbackUrl,
}: {
  roles: DemoRole[];
  callbackUrl?: string;
}) {
  const [state, formAction, pending] = useActionState(
    demoLoginAction,
    initialState,
  );
  if (roles.length === 0) return null;

  return (
    <section
      aria-labelledby="demo-heading"
      className="mt-6 rounded-2xl border border-dashed bg-muted/40 p-5"
    >
      <h2 id="demo-heading" className="text-sm font-semibold">
        Just looking around?
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Explore Eventier Clock with a shared demo account. Bookings are
        simulated and no payment is taken.
      </p>
      <FormError message={state.error} />
      <div className="mt-4 grid gap-2">
        {roles.map((role) => (
          <form key={role} action={formAction}>
            <input type="hidden" name="role" value={role} />
            {callbackUrl && role === "user" && (
              <input type="hidden" name="callbackUrl" value={callbackUrl} />
            )}
            <Button
              type="submit"
              variant="outline"
              size="lg"
              className="h-10 w-full"
              disabled={pending}
            >
              {pending ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : role === "user" ? (
                <UserRound aria-hidden="true" />
              ) : (
                <ShieldCheck aria-hidden="true" />
              )}
              {role === "user"
                ? "Continue as demo user"
                : "Continue as demo admin"}
            </Button>
          </form>
        ))}
      </div>
    </section>
  );
}
