import type { EventStatus } from "@/generated/prisma/enums";

/**
 * Event status rules.
 *
 *   DRAFT ──publish──▶ PUBLISHED ──unpublish──▶ DRAFT
 *     └──────cancel──────┴──────────▶ CANCELLED (final)
 *
 * Only PUBLISHED events are public and bookable. Cancelled events stay
 * cancelled: they can't be published, edited or featured again.
 */
export type EventStatusAction = "publish" | "unpublish" | "cancel";

const TARGET: Record<EventStatusAction, EventStatus> = {
  publish: "PUBLISHED",
  unpublish: "DRAFT",
  cancel: "CANCELLED",
};

const ALLOWED_FROM: Record<EventStatusAction, EventStatus[]> = {
  publish: ["DRAFT"],
  unpublish: ["PUBLISHED"],
  cancel: ["DRAFT", "PUBLISHED"],
};

export type TransitionCheck =
  | { ok: true; to: EventStatus }
  | { ok: false; reason: "INVALID_TRANSITION" | "EVENT_STARTED" };

/**
 * Whether `action` is allowed for an event in `status` starting at `startsAt`.
 * Publishing or cancelling an event that has already started makes no sense,
 * so both are refused; unpublishing a past event (to hide it) is allowed.
 */
export function checkTransition(
  action: EventStatusAction,
  status: EventStatus,
  startsAt: Date,
  now: Date = new Date(),
): TransitionCheck {
  if (!ALLOWED_FROM[action].includes(status)) {
    return { ok: false, reason: "INVALID_TRANSITION" };
  }
  if ((action === "publish" || action === "cancel") && startsAt <= now) {
    return { ok: false, reason: "EVENT_STARTED" };
  }
  return { ok: true, to: TARGET[action] };
}

/** The status actions to offer for an event (the server re-checks each one). */
export function availableActions(
  status: EventStatus,
  startsAt: Date,
  now: Date = new Date(),
): EventStatusAction[] {
  return (["publish", "unpublish", "cancel"] as const).filter(
    (action) => checkTransition(action, status, startsAt, now).ok,
  );
}

/** Statuses from which the event details can still be edited. */
export function isEditable(status: EventStatus): boolean {
  return status !== "CANCELLED";
}
