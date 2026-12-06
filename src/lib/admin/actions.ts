"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";

import {
  eventFormErrors,
  eventFormSchema,
  readEventForm,
  type EventFormErrors,
  type EventFormValues,
} from "@/lib/admin/event-form";
import {
  adminErrorMessage,
  changeEventStatus,
  createEvent,
  deleteEvent,
  setEventFeatured,
  updateEvent,
} from "@/lib/admin/events-service";
import type { EventStatusAction } from "@/lib/admin/transitions";
import { AuthorizationError, assertAdmin } from "@/lib/auth/session";
import { isValidId } from "@/lib/bookings/validation";
import { db } from "@/lib/db";
import { EVENTS_CACHE_TAG } from "@/lib/events/queries";

/*
 * Admin server actions. Server actions are public HTTP endpoints, so every
 * exported action starts by checking the caller's ADMIN role against the
 * database (verifyAdmin → assertAdmin), whatever the proxy or the UI did.
 * Event ids and values from the form are validated again here, and the
 * business rules live in events-service.ts.
 */

const NOT_ALLOWED = "You need to be an administrator to do that.";
const EVENT_GONE = "This event no longer exists.";

export type EventFormState = {
  error?: string;
  fieldErrors?: EventFormErrors;
  /** What was submitted, so the form keeps the admin's input after an error. */
  values?: EventFormValues;
};

export type AdminActionState = {
  error?: string;
  success?: string;
};

/** True only for a signed-in user whose current database role is ADMIN. */
async function verifyAdmin(): Promise<boolean> {
  try {
    await assertAdmin();
    return true;
  } catch (error) {
    if (error instanceof AuthorizationError) return false;
    throw error;
  }
}

function readEventId(formData: FormData): string | null {
  const id = formData.get("eventId");
  return typeof id === "string" && isValidId(id) ? id : null;
}

const STATUS_ACTIONS: EventStatusAction[] = ["publish", "unpublish", "cancel"];

const STATUS_SUCCESS: Record<EventStatusAction, string> = {
  publish: "Event published. It's now visible and bookable.",
  unpublish:
    "Event unpublished. It's back to draft and hidden from the public.",
  cancel: "Event cancelled.",
};

export async function createEventAction(
  _previous: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  if (!(await verifyAdmin())) return { error: NOT_ALLOWED };

  const values = readEventForm(formData);
  const parsed = eventFormSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: eventFormErrors(parsed.error),
      values,
    };
  }

  const result = await createEvent(db, parsed.data);
  if (!result.ok) {
    return result.error === "START_IN_PAST"
      ? { fieldErrors: { startsAt: adminErrorMessage(result) }, values }
      : { error: adminErrorMessage(result), values };
  }

  // New events start as drafts, so public pages don't change yet; the tag is
  // refreshed anyway so admin and public views never disagree.
  updateTag(EVENTS_CACHE_TAG);
  redirect(`/admin/events/${result.value.id}?saved=created`);
}

export async function updateEventAction(
  _previous: EventFormState,
  formData: FormData,
): Promise<EventFormState> {
  if (!(await verifyAdmin())) return { error: NOT_ALLOWED };

  const eventId = readEventId(formData);
  if (!eventId) return { error: EVENT_GONE };

  const values = readEventForm(formData);
  const parsed = eventFormSchema.safeParse(values);
  if (!parsed.success) {
    return {
      error: "Please fix the highlighted fields.",
      fieldErrors: eventFormErrors(parsed.error),
      values,
    };
  }

  const result = await updateEvent(db, eventId, parsed.data);
  if (!result.ok) {
    if (result.error === "CAPACITY_BELOW_SOLD") {
      return { fieldErrors: { capacity: adminErrorMessage(result) }, values };
    }
    if (result.error === "START_IN_PAST") {
      return { fieldErrors: { startsAt: adminErrorMessage(result) }, values };
    }
    return { error: adminErrorMessage(result), values };
  }

  updateTag(EVENTS_CACHE_TAG);
  redirect(`/admin/events/${eventId}?saved=updated`);
}

export async function changeEventStatusAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await verifyAdmin())) return { error: NOT_ALLOWED };

  const eventId = readEventId(formData);
  if (!eventId) return { error: EVENT_GONE };
  const action = formData.get("action");
  if (!STATUS_ACTIONS.includes(action as EventStatusAction)) {
    return { error: "Unknown status change." };
  }
  const statusAction = action as EventStatusAction;

  const result = await changeEventStatus(db, eventId, statusAction);
  if (!result.ok) return { error: adminErrorMessage(result) };

  updateTag(EVENTS_CACHE_TAG);
  const { cancelledBookings } = result.value;
  const success =
    statusAction === "cancel" && cancelledBookings > 0
      ? `Event cancelled. ${cancelledBookings} confirmed booking${cancelledBookings === 1 ? " was" : "s were"} cancelled with it.`
      : STATUS_SUCCESS[statusAction];
  return { success };
}

export async function setEventFeaturedAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await verifyAdmin())) return { error: NOT_ALLOWED };

  const eventId = readEventId(formData);
  if (!eventId) return { error: EVENT_GONE };
  const featured = formData.get("featured");
  if (featured !== "true" && featured !== "false") {
    return { error: "Unknown featured value." };
  }

  const result = await setEventFeatured(db, eventId, featured === "true");
  if (!result.ok) return { error: adminErrorMessage(result) };

  updateTag(EVENTS_CACHE_TAG);
  return {
    success: result.value.isFeatured
      ? "Event is now featured on the home page (when published)."
      : "Event is no longer featured.",
  };
}

export async function deleteEventAction(
  _previous: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  if (!(await verifyAdmin())) return { error: NOT_ALLOWED };

  const eventId = readEventId(formData);
  if (!eventId) return { error: EVENT_GONE };

  const result = await deleteEvent(db, eventId);
  if (!result.ok) return { error: adminErrorMessage(result) };

  updateTag(EVENTS_CACHE_TAG);
  redirect("/admin/events?deleted=1");
}
