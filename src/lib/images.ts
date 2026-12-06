/**
 * Event images are either bundled site paths ("/images/events/music.svg") or
 * https URLs entered by an admin. External URLs are rendered unoptimized, so
 * the image optimizer never fetches arbitrary hosts on the server.
 */
export function isExternalImage(src: string): boolean {
  return /^https?:\/\//i.test(src);
}
