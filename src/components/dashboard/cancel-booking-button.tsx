"use client";

import { LoaderCircle } from "lucide-react";
import { useActionState, useState } from "react";

import { FormError } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import {
  type CancelFormState,
  cancelBookingAction,
} from "@/lib/bookings/actions";
import type { DashboardTab } from "@/lib/bookings/dashboard";

const initialState: CancelFormState = {};

/**
 * Two-step cancel: the first click asks for confirmation, the second submits.
 * Showing this button is only a convenience; the server decides whether the
 * booking can really be cancelled.
 */
export function CancelBookingButton({
  bookingId,
  quantity,
  tab,
}: {
  bookingId: string;
  quantity: number;
  tab: DashboardTab;
}) {
  const [state, formAction, pending] = useActionState(
    cancelBookingAction,
    initialState,
  );
  const [confirming, setConfirming] = useState(false);
  const tickets = quantity === 1 ? "1 ticket" : `${quantity} tickets`;

  if (!confirming) {
    return (
      <div className="space-y-2">
        <Button variant="outline" onClick={() => setConfirming(true)}>
          Cancel booking
        </Button>
        <FormError message={state.error} />
      </div>
    );
  }

  return (
    <form
      action={formAction}
      className="w-full space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
      aria-busy={pending}
    >
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="tab" value={tab} />
      <p className="text-sm">
        Cancel this booking and release {tickets}? This can&apos;t be undone.
      </p>
      <FormError message={state.error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden="true" />
              Cancelling…
            </>
          ) : (
            "Yes, cancel booking"
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={() => setConfirming(false)}
        >
          Keep booking
        </Button>
      </div>
    </form>
  );
}
