"use client";

import { LoaderCircle } from "lucide-react";
import { useActionState, useState } from "react";

import { FormError } from "@/components/auth/form-field";
import { Button } from "@/components/ui/button";
import {
  type AdminActionState,
  changeEventStatusAction,
  deleteEventAction,
  setEventFeaturedAction,
} from "@/lib/admin/actions";
import type { EventStatusAction } from "@/lib/admin/transitions";

const initialState: AdminActionState = {};

function Success({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="status"
      className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
    >
      {message}
    </p>
  );
}

function Pending({ label }: { label: string }) {
  return (
    <>
      <LoaderCircle className="animate-spin" aria-hidden="true" />
      {label}
    </>
  );
}

/**
 * Status, featured and delete controls for one event. Which buttons appear is
 * only a convenience: every action re-checks the admin role and the business
 * rules on the server.
 */
export function EventActions({
  eventId,
  actions,
  isFeatured,
  canFeature,
  canDelete,
  confirmedBookings,
}: {
  eventId: string;
  actions: EventStatusAction[];
  isFeatured: boolean;
  canFeature: boolean;
  canDelete: boolean;
  confirmedBookings: number;
}) {
  const [statusState, statusAction, statusPending] = useActionState(
    changeEventStatusAction,
    initialState,
  );
  const [featuredState, featuredAction, featuredPending] = useActionState(
    setEventFeaturedAction,
    initialState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteEventAction,
    initialState,
  );
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const busy = statusPending || featuredPending || deletePending;
  const canCancel = actions.includes("cancel");
  const bookingsText =
    confirmedBookings === 1
      ? "its 1 confirmed booking"
      : `its ${confirmedBookings} confirmed bookings`;

  return (
    <div className="space-y-4">
      <Success message={statusState.success} />
      <FormError message={statusState.error} />

      {(actions.includes("publish") || actions.includes("unpublish")) && (
        <form action={statusAction}>
          <input type="hidden" name="eventId" value={eventId} />
          {actions.includes("publish") ? (
            <>
              <input type="hidden" name="action" value="publish" />
              <Button type="submit" className="w-full" disabled={busy}>
                {statusPending ? (
                  <Pending label="Publishing…" />
                ) : (
                  "Publish event"
                )}
              </Button>
            </>
          ) : (
            <>
              <input type="hidden" name="action" value="unpublish" />
              <Button
                type="submit"
                variant="outline"
                className="w-full"
                disabled={busy}
              >
                {statusPending ? (
                  <Pending label="Unpublishing…" />
                ) : (
                  "Unpublish (back to draft)"
                )}
              </Button>
            </>
          )}
        </form>
      )}

      {canFeature && (
        <form action={featuredAction} className="space-y-2">
          <input type="hidden" name="eventId" value={eventId} />
          <input
            type="hidden"
            name="featured"
            value={isFeatured ? "false" : "true"}
          />
          <Button
            type="submit"
            variant="outline"
            className="w-full"
            disabled={busy}
          >
            {featuredPending ? (
              <Pending label="Saving…" />
            ) : isFeatured ? (
              "Remove from featured"
            ) : (
              "Mark as featured"
            )}
          </Button>
          <Success message={featuredState.success} />
          <FormError message={featuredState.error} />
        </form>
      )}

      {canCancel &&
        (confirmCancel ? (
          <form
            action={statusAction}
            className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
          >
            <input type="hidden" name="eventId" value={eventId} />
            <input type="hidden" name="action" value="cancel" />
            <p className="text-sm">
              Cancel this event?{" "}
              {confirmedBookings > 0
                ? `This also cancels ${bookingsText} and releases the tickets. `
                : ""}
              It can&apos;t be undone.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="destructive" disabled={busy}>
                {statusPending ? (
                  <Pending label="Cancelling…" />
                ) : (
                  "Yes, cancel event"
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => setConfirmCancel(false)}
              >
                Keep event
              </Button>
            </div>
          </form>
        ) : (
          <Button
            variant="destructive"
            className="w-full"
            disabled={busy}
            onClick={() => setConfirmCancel(true)}
          >
            Cancel event
          </Button>
        ))}

      {canDelete &&
        (confirmDelete ? (
          <form
            action={deleteAction}
            className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3"
          >
            <input type="hidden" name="eventId" value={eventId} />
            <p className="text-sm">
              Delete this event permanently? It has no bookings. This can&apos;t
              be undone.
            </p>
            <FormError message={deleteState.error} />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="destructive" disabled={busy}>
                {deletePending ? <Pending label="Deleting…" /> : "Yes, delete"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Keep event
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-2">
            <Button
              variant="ghost"
              className="w-full text-destructive hover:text-destructive"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              Delete event
            </Button>
            <FormError message={deleteState.error} />
          </div>
        ))}
    </div>
  );
}
