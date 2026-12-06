import { z } from "zod";

import { EventCategory } from "@/generated/prisma/enums";

/**
 * The admin create/edit event form: parsing and validation, shared by the
 * server actions and the tests. All money is converted to integer cents.
 */

export const MAX_PRICE_CENTS = 1_000_000_00; // $1,000,000 is plenty
export const MAX_CAPACITY = 100_000;

/**
 * "25", "25.5", "25.50", "1,250.00" → cents, without floating-point maths.
 * Returns null for anything else (negative, more than 2 decimals, text).
 */
export function parsePriceToCents(input: string): number | null {
  const value = input.trim().replace(/^\$/, "").replace(/,/g, "");
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(value);
  if (!match) return null;
  const cents =
    Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** Cents → "25.00" for the price input. */
export function centsToPriceInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

/**
 * Event times are the venue's wall-clock time stored as UTC (see
 * src/lib/format.ts). A datetime-local value "2026-12-20T19:00" is therefore
 * read as 19:00 UTC, and shown back the same way.
 */
export function parseEventDateTime(input: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input)) return null;
  const date = new Date(`${input}:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Date → "2026-12-20T19:00" for a datetime-local input. */
export function toDateTimeInput(date: Date): string {
  return date.toISOString().slice(0, 16);
}

/** A site path ("/images/…") or an https URL. */
export function isAllowedImageUrl(value: string): boolean {
  if (value.startsWith("/")) {
    return !value.startsWith("//") && !/[\\\s]/.test(value);
  }
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/** The bundled cover image for a category, used when no image is given. */
export function defaultImageFor(category: EventCategory): string {
  return `/images/events/${category.toLowerCase()}.svg`;
}

const text = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} is required.` })
    .trim()
    .min(
      min,
      min === 1
        ? `${label} is required.`
        : `${label} must be at least ${min} characters.`,
    )
    .max(max, `${label} must be ${max} characters or fewer.`);

export const eventFormSchema = z
  .object({
    title: text("Title", 3, 120),
    description: text("Description", 20, 5000),
    category: z.enum(EventCategory, { error: "Choose a category." }),
    venue: text("Venue", 2, 120),
    city: text("City", 2, 80),
    startsAt: z
      .string({ error: "Choose a date and time." })
      .transform((value, ctx) => {
        const date = parseEventDateTime(value);
        if (!date) {
          ctx.addIssue({
            code: "custom",
            message: "Choose a valid date and time.",
          });
          return z.NEVER;
        }
        return date;
      }),
    priceCents: z
      .string({ error: "Enter a ticket price." })
      .transform((value, ctx) => {
        const cents = parsePriceToCents(value);
        if (cents === null || cents > MAX_PRICE_CENTS) {
          ctx.addIssue({
            code: "custom",
            message: "Enter a price like 25 or 25.50 (0 for a free event).",
          });
          return z.NEVER;
        }
        return cents;
      }),
    capacity: z.coerce
      .number({ error: "Enter a capacity." })
      .int("Capacity must be a whole number.")
      .min(1, "Capacity must be at least 1.")
      .max(
        MAX_CAPACITY,
        `Capacity can be at most ${MAX_CAPACITY.toLocaleString("en-US")}.`,
      ),
    imageUrl: z
      .string()
      .trim()
      .max(500, "Image URL is too long.")
      .refine((value) => value === "" || isAllowedImageUrl(value), {
        message:
          "Use a site path like /images/events/music.svg or an https:// URL.",
      }),
    isFeatured: z.boolean(),
  })
  .transform(({ imageUrl, ...rest }) => ({
    ...rest,
    imageUrl: imageUrl || defaultImageFor(rest.category),
  }));

export type EventFormInput = z.infer<typeof eventFormSchema>;
export type EventFormField = keyof z.input<typeof eventFormSchema>;

const FIELDS: EventFormField[] = [
  "title",
  "description",
  "category",
  "venue",
  "city",
  "startsAt",
  "priceCents",
  "capacity",
  "imageUrl",
  "isFeatured",
];

/** The raw form values, as submitted (the price is still text). */
export type EventFormValues = {
  title: string;
  description: string;
  category: string;
  venue: string;
  city: string;
  startsAt: string;
  priceCents: string;
  capacity: string;
  imageUrl: string;
  isFeatured: boolean;
};

/** Reads the form fields from FormData (unknown fields, like a slug or status, are ignored). */
export function readEventForm(formData: FormData): EventFormValues {
  const get = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  return {
    title: get("title"),
    description: get("description"),
    category: get("category"),
    venue: get("venue"),
    city: get("city"),
    startsAt: get("startsAt"),
    priceCents: get("price"),
    capacity: get("capacity"),
    imageUrl: get("imageUrl"),
    isFeatured: formData.get("isFeatured") === "on",
  };
}

export type EventFormErrors = Partial<Record<EventFormField, string>>;

export function eventFormErrors(error: z.ZodError): EventFormErrors {
  const errors: EventFormErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (
      FIELDS.includes(field as EventFormField) &&
      !errors[field as EventFormField]
    ) {
      errors[field as EventFormField] = issue.message;
    }
  }
  return errors;
}
