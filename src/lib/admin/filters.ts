import { EventStatus } from "@/generated/prisma/enums";

/** Search and status filter for the admin event list (?q=…&status=…). */
export type AdminEventFilters = {
  q: string;
  status: EventStatus | null;
};

export const ADMIN_STATUS_OPTIONS: { value: EventStatus; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "CANCELLED", label: "Cancelled" },
];

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  CANCELLED: "Cancelled",
};

const MAX_QUERY_LENGTH = 100;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export function parseAdminEventFilters(
  params: Record<string, string | string[] | undefined>,
): AdminEventFilters {
  const q = first(params.q).trim().slice(0, MAX_QUERY_LENGTH);
  const rawStatus = first(params.status).toUpperCase();
  const status = (Object.values(EventStatus) as string[]).includes(rawStatus)
    ? (rawStatus as EventStatus)
    : null;
  return { q, status };
}
