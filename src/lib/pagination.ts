export type PageItem = number | "ellipsis";

/**
 * Page numbers to show in a pagination bar: always the first and last page,
 * plus up to `siblings` pages either side of the current one.
 *
 * e.g. getPageItems(6, 10) → [1, "ellipsis", 5, 6, 7, "ellipsis", 10]
 */
export function getPageItems(
  current: number,
  pageCount: number,
  siblings = 1,
): PageItem[] {
  if (pageCount <= 0) return [];

  // Small enough to show every page without gaps.
  if (pageCount <= 5 + siblings * 2) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }

  const start = Math.max(current - siblings, 2);
  const end = Math.min(current + siblings, pageCount - 1);
  const items: PageItem[] = [1];

  if (start > 2) items.push("ellipsis");
  for (let page = start; page <= end; page++) items.push(page);
  if (end < pageCount - 1) items.push("ellipsis");

  items.push(pageCount);
  return items;
}
