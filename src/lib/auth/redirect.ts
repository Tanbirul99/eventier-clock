export const DEFAULT_LOGIN_REDIRECT = "/dashboard";

/** Pages that make no sense to return to after signing in. */
const AUTH_PAGES = ["/login", "/register"];

/**
 * Returns a safe, same-site path to redirect to after login, or the default.
 *
 * Only relative paths such as "/events?q=jazz" are allowed. Absolute URLs,
 * protocol-relative URLs ("//evil.com") and backslash tricks ("/\evil.com")
 * are rejected, which prevents open redirects to other sites.
 */
export function getSafeRedirect(
  value: unknown,
  fallback: string = DEFAULT_LOGIN_REDIRECT,
): string {
  if (typeof value !== "string" || value.length === 0 || value.length > 512) {
    return fallback;
  }
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  // Browsers treat "\" like "/", and control characters can hide a host.
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return fallback;

  // Resolve against a dummy origin and make sure we stayed on it.
  let url: URL;
  try {
    url = new URL(value, "http://localhost");
  } catch {
    return fallback;
  }
  if (url.origin !== "http://localhost") return fallback;
  if (AUTH_PAGES.includes(url.pathname)) return fallback;

  return `${url.pathname}${url.search}${url.hash}`;
}

/** `/login?callbackUrl=…` for sending a visitor to log in and come back. */
export function loginUrlFor(path: string): string {
  const safe = getSafeRedirect(path, "");
  return safe ? `/login?callbackUrl=${encodeURIComponent(safe)}` : "/login";
}

/**
 * Where to send a request whose session cookie belongs to an account that no
 * longer exists: a route that clears the cookie, then shows the login page.
 */
export const STALE_SESSION_PATH = "/auth/session-expired";

export function staleSessionUrlFor(path: string): string {
  const safe = getSafeRedirect(path, "");
  return safe
    ? `${STALE_SESSION_PATH}?callbackUrl=${encodeURIComponent(safe)}`
    : STALE_SESSION_PATH;
}
