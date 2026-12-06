"use client";

import { LoaderCircle, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useActionState, useEffect, useId, useRef, useState } from "react";

import { FormError } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import { loginUrlFor } from "@/lib/auth/redirect";
import {
  type BookingFormState,
  bookTicketsAction,
} from "@/lib/bookings/actions";
import { formatPrice } from "@/lib/format";

const initialState: BookingFormState = {};

export function BookingForm({
  eventId,
  priceCents,
  maxQuantity,
}: {
  eventId: string;
  priceCents: number;
  /** The smaller of 10 and the tickets left (at least 1). */
  maxQuantity: number;
}) {
  const [state, formAction, pending] = useActionState(
    bookTicketsAction,
    initialState,
  );
  const [selected, setSelected] = useState(1);
  const pathname = usePathname();
  const labelId = useId();

  // If availability dropped (for example after a failed attempt refreshed the
  // page), keep the selection within the new limit.
  const quantity = Math.min(Math.max(selected, 1), maxQuantity);
  const total = priceCents * quantity;

  // Blocks a second submit fired before React re-renders with `pending`
  // (for example a fast double click). Released once the request settles.
  const submitting = useRef(false);
  useEffect(() => {
    if (!pending) submitting.current = false;
  }, [pending]);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (submitting.current) {
          event.preventDefault();
          return;
        }
        submitting.current = true;
      }}
      className="space-y-5"
      aria-busy={pending}
    >
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="quantity" value={quantity} />

      <div className="flex items-center justify-between gap-4">
        <div>
          <p id={labelId} className="font-medium">
            Tickets
          </p>
          <p className="text-xs text-muted-foreground">
            Up to {maxQuantity} per booking
          </p>
        </div>
        <div
          role="group"
          aria-labelledby={labelId}
          className="flex items-center gap-2"
        >
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Remove one ticket"
            disabled={pending || quantity <= 1}
            onClick={() => setSelected(quantity - 1)}
          >
            <Minus />
          </Button>
          <output
            aria-live="polite"
            aria-label={`${quantity} ${quantity === 1 ? "ticket" : "tickets"}`}
            className="w-8 text-center text-lg font-semibold tabular-nums"
          >
            {quantity}
          </output>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Add one ticket"
            disabled={pending || quantity >= maxQuantity}
            onClick={() => setSelected(quantity + 1)}
          >
            <Plus />
          </Button>
        </div>
      </div>

      <div className="flex items-baseline justify-between gap-4 rounded-lg bg-muted/60 px-3 py-2.5">
        <span className="text-sm text-muted-foreground">
          Total booking value
          <span className="block text-xs">
            {quantity} × {formatPrice(priceCents)}
          </span>
        </span>
        <output
          aria-live="polite"
          className="font-heading text-xl font-semibold tabular-nums"
        >
          {formatPrice(total)}
        </output>
      </div>

      <FormError message={state.error} />
      {state.code === "UNAUTHENTICATED" && (
        <Link
          href={loginUrlFor(pathname)}
          className="block text-sm font-medium text-primary hover:underline"
        >
          Log in again to continue
        </Link>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            Booking…
          </>
        ) : (
          "Book now"
        )}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Mock booking: no payment is taken.
      </p>
    </form>
  );
}
