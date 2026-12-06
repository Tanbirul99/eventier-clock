import { z } from "zod";

import { MAX_TICKETS_PER_BOOKING } from "@/lib/bookings/rules";

/** Database ids are cuids: short, lowercase letters and digits. */
const ID_PATTERN = /^[a-z0-9]{1,40}$/;

export function isValidId(value: string): boolean {
  return ID_PATTERN.test(value);
}

/** Input to the booking action. Only the event and quantity come from the form. */
export const bookingInputSchema = z.object({
  eventId: z
    .string({ error: "This event could not be found." })
    .regex(ID_PATTERN, "This event could not be found."),
  quantity: z.coerce
    .number({ error: "Choose how many tickets you want." })
    .int("Choose a whole number of tickets.")
    .min(1, "Choose at least 1 ticket.")
    .max(
      MAX_TICKETS_PER_BOOKING,
      `You can book up to ${MAX_TICKETS_PER_BOOKING} tickets at a time.`,
    ),
});

export type BookingInput = z.infer<typeof bookingInputSchema>;
