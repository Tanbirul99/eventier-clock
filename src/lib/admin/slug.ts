/** Longest slug we generate (the public route accepts up to 120 characters). */
export const MAX_SLUG_LENGTH = 80;

/** Same rule the public event route uses to accept a slug. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * A URL-friendly slug from an event title, e.g.
 * "Café Jazz & Blues: Live!" → "cafe-jazz-blues-live".
 */
export function slugify(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, "");
  return slug || "event";
}

/**
 * The first free slug: `base`, then `base-2`, `base-3`… given the slugs that
 * already start with `base`. The database's unique index still has the final
 * say (the service retries if a concurrent request takes the same slug).
 */
export function nextAvailableSlug(
  base: string,
  taken: Iterable<string>,
): string {
  const used = new Set(taken);
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, MAX_SLUG_LENGTH - suffix.length).replace(/-+$/g, "")}${suffix}`;
    if (!used.has(candidate)) return candidate;
  }
}
