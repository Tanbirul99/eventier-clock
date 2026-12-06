import { Ticket } from "lucide-react";

import { BookingStatusBadge } from "@/components/bookings/booking-status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import type { AdminBookingRow } from "@/lib/admin/queries";
import { formatAmount } from "@/lib/format";

const dateTime = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});

/** Read-only list of an event's bookings for admins. */
export function BookingsTable({ bookings }: { bookings: AdminBookingRow[] }) {
  if (bookings.length === 0) {
    return (
      <EmptyState
        icon={Ticket}
        title="No bookings yet"
        description="Bookings for this event will appear here."
        className="py-10"
      />
    );
  }

  return (
    <div className="relative overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[52rem] text-sm">
        <thead className="bg-muted/50 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Reference
            </th>
            <th scope="col" className="px-4 py-3">
              Booked by
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Qty
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Unit price
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Total
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            <th scope="col" className="px-4 py-3">
              Booked on (UTC)
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {bookings.map((booking) => (
            <tr key={booking.id}>
              <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                {booking.reference}
              </td>
              <td className="max-w-56 px-4 py-3">
                <span className="block truncate font-medium">
                  {booking.user.name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {booking.user.email}
                </span>
              </td>
              <td className="px-4 py-3 text-right tabular-nums">
                {booking.quantity}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                {formatAmount(booking.unitPriceCents)}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                {formatAmount(booking.totalPriceCents)}
              </td>
              <td className="px-4 py-3">
                <BookingStatusBadge status={booking.status} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                <time dateTime={booking.createdAt.toISOString()}>
                  {dateTime.format(booking.createdAt)}
                </time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
