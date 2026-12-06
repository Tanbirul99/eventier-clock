"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";

import { FormError, FormField } from "@/components/auth/form-field";
import { Button, buttonVariants } from "@/components/ui/button";
import type { EventFormState } from "@/lib/admin/actions";
import type { EventFormValues } from "@/lib/admin/event-form";
import { CATEGORIES } from "@/lib/events/categories";

type EventFormAction = (
  previous: EventFormState,
  formData: FormData,
) => Promise<EventFormState>;

const initialState: EventFormState = {};

const controlClass =
  "w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm";

/**
 * Create and edit form for events. Every value is validated again on the
 * server (Zod) and the business rules (future date, capacity ≥ tickets sold)
 * are enforced by the admin service; the browser checks are only hints.
 */
export function EventForm({
  action,
  defaults,
  eventId,
  ticketsSold = 0,
  submitLabel,
  cancelHref,
}: {
  action: EventFormAction;
  defaults: EventFormValues;
  /** Set when editing. */
  eventId?: string;
  ticketsSold?: number;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, initialState);
  const values = state.values ?? defaults;
  const errors = state.fieldErrors ?? {};

  return (
    <form
      action={formAction}
      className="space-y-8"
      noValidate
      aria-busy={pending}
    >
      {eventId && <input type="hidden" name="eventId" value={eventId} />}
      <FormError message={state.error} />

      <fieldset className="space-y-5">
        <legend className="mb-4 font-heading text-lg font-semibold">
          Details
        </legend>
        <FormField
          name="title"
          label="Title"
          required
          maxLength={120}
          defaultValue={values.title}
          error={errors.title}
          hint={
            eventId
              ? "The page address only changes while the event is a draft."
              : "The page address (slug) is created from the title."
          }
        />
        <div className="space-y-1.5">
          <label htmlFor="field-description" className="text-sm font-medium">
            Description
          </label>
          <textarea
            id="field-description"
            name="description"
            required
            rows={6}
            maxLength={5000}
            defaultValue={values.description}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={
              errors.description ? "field-description-error" : undefined
            }
            className={`${controlClass} min-h-32 py-2`}
          />
          {errors.description && (
            <p
              id="field-description-error"
              className="text-sm text-destructive"
            >
              {errors.description}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="field-category" className="text-sm font-medium">
            Category
          </label>
          {/* React doesn't re-apply a select's defaultValue when a form
              action resets the form, so remount it with the submitted value. */}
          <select
            key={values.category}
            id="field-category"
            name="category"
            required
            defaultValue={values.category}
            aria-invalid={errors.category ? true : undefined}
            aria-describedby={
              errors.category ? "field-category-error" : undefined
            }
            className={`${controlClass} h-10`}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
          {errors.category && (
            <p id="field-category-error" className="text-sm text-destructive">
              {errors.category}
            </p>
          )}
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-4 font-heading text-lg font-semibold">
          Where and when
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            name="venue"
            label="Venue"
            required
            maxLength={120}
            defaultValue={values.venue}
            error={errors.venue}
          />
          <FormField
            name="city"
            label="City"
            required
            maxLength={80}
            defaultValue={values.city}
            error={errors.city}
          />
        </div>
        <FormField
          name="startsAt"
          label="Date and time"
          type="datetime-local"
          required
          defaultValue={values.startsAt}
          error={errors.startsAt}
          hint="Local time at the venue."
        />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-4 font-heading text-lg font-semibold">
          Tickets
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            name="price"
            label="Ticket price (USD)"
            inputMode="decimal"
            required
            placeholder="25.00"
            defaultValue={values.priceCents}
            error={errors.priceCents}
            hint="Use 0 for a free event."
          />
          <FormField
            name="capacity"
            label="Capacity"
            type="number"
            inputMode="numeric"
            required
            min={Math.max(1, ticketsSold)}
            step={1}
            defaultValue={values.capacity}
            error={errors.capacity}
            hint={
              ticketsSold > 0
                ? `${ticketsSold} tickets already sold; capacity can't go below that.`
                : "Total number of tickets available."
            }
          />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-4 font-heading text-lg font-semibold">
          Presentation
        </legend>
        <FormField
          name="imageUrl"
          label="Image URL (optional)"
          maxLength={500}
          placeholder="/images/events/music.svg or https://…"
          defaultValue={values.imageUrl}
          error={errors.imageUrl}
          hint="Leave blank to use the category's cover image."
        />
        <label className="flex items-start gap-3 rounded-lg border p-3">
          <input
            type="checkbox"
            name="isFeatured"
            defaultChecked={values.isFeatured}
            className="mt-0.5 size-4 accent-primary"
          />
          <span className="text-sm">
            <span className="font-medium">Feature on the home page</span>
            <span className="block text-muted-foreground">
              Featured events are highlighted once they&apos;re published.
            </span>
          </span>
        </label>
      </fieldset>

      <div className="flex flex-wrap gap-2 border-t pt-6">
        <Button type="submit" size="lg" className="h-10" disabled={pending}>
          {pending ? (
            <>
              <LoaderCircle className="animate-spin" aria-hidden="true" />
              Saving…
            </>
          ) : (
            submitLabel
          )}
        </Button>
        <Link
          href={cancelHref}
          className={buttonVariants({
            variant: "ghost",
            size: "lg",
            className: "h-10",
          })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
