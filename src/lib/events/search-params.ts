import type { EventCategory } from "@/generated/prisma/enums";
import { getCategoryBySlug } from "@/lib/events/categories";

export const EVENTS_PAGE_SIZE = 9;
export const MAX_QUERY_LENGTH = 100;
const MAX_PAGE = 1000;

export type RawSearchParams = Record<string, string | string[] | undefined>;

export type EventFilters = {
  /** Trimmed search text, empty string when not searching. */
  q: string;
  category?: EventCategory;
  /** 1-based page number. */
  page: number;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Turns untrusted URL query parameters into safe, typed filters.
 * Invalid values fall back to defaults instead of throwing.
 */
export function parseEventFilters(params: RawSearchParams): EventFilters {
  const q = (first(params.q) ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);

  const categorySlug = first(params.category);
  const category = categorySlug
    ? getCategoryBySlug(categorySlug)?.value
    : undefined;

  const pageText = first(params.page) ?? "";
  const pageNumber = /^\d{1,4}$/.test(pageText) ? Number(pageText) : 1;
  const page = Math.min(Math.max(pageNumber, 1), MAX_PAGE);

  return { q, category, page };
}

/** Builds an `/events` URL, leaving out default values to keep URLs clean. */
export function buildEventsHref(filters: Partial<EventFilters>): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category) params.set("category", filters.category.toLowerCase());
  if (filters.page && filters.page > 1) {
    params.set("page", String(filters.page));
  }
  const query = params.toString();
  return query ? `/events?${query}` : "/events";
}
