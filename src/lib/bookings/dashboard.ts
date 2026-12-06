/**
 * Pure helpers for the user dashboard: which section a booking belongs to,
 * and which section is selected in the URL.
 */

export const DASHBOARD_TABS = ["upcoming", "past", "history"] as const;
export type DashboardTab = (typeof DASHBOARD_TABS)[number];

export const DASHBOARD_TAB_LABELS: Record<DashboardTab, string> = {
  upcoming: "Upcoming",
  past: "Past",
  history: "History",
};

/** The selected tab from `?tab=`, defaulting to upcoming bookings. */
export function parseDashboardTab(value: unknown): DashboardTab {
  const first = Array.isArray(value) ? value[0] : value;
  return DASHBOARD_TABS.find((tab) => tab === first) ?? "upcoming";
}

type GroupableBooking = {
  status: "CONFIRMED" | "CANCELLED";
  createdAt: Date;
  event: { startsAt: Date };
};

export type GroupedBookings<T> = {
  /** Confirmed bookings for events that haven't started, soonest first. */
  upcoming: T[];
  /** Confirmed bookings for events that have started, most recent first. */
  past: T[];
  /** Every booking, including cancelled ones, newest booking first. */
  history: T[];
};

export function groupBookings<T extends GroupableBooking>(
  bookings: T[],
  now: Date = new Date(),
): GroupedBookings<T> {
  const confirmed = bookings.filter((b) => b.status === "CONFIRMED");
  const startsAt = (b: T) => b.event.startsAt.getTime();

  return {
    upcoming: confirmed
      .filter((b) => b.event.startsAt > now)
      .sort((a, b) => startsAt(a) - startsAt(b)),
    past: confirmed
      .filter((b) => b.event.startsAt <= now)
      .sort((a, b) => startsAt(b) - startsAt(a)),
    history: [...bookings].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    ),
  };
}
