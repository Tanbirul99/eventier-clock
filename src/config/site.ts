/** Production URL on Vercel, localhost during development. */
const url = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export type NavItem = { title: string; href: string };

export const siteConfig = {
  name: "Eventier Clock",
  url,
  description:
    "Discover upcoming events and book tickets in seconds. Concerts, conferences, workshops and more.",
  mainNav: [
    { title: "Home", href: "/" },
    { title: "Events", href: "/events" },
  ] satisfies NavItem[],
  authNav: {
    login: { title: "Log in", href: "/login" },
    register: { title: "Register", href: "/register" },
  } satisfies Record<string, NavItem>,
  /** Links for signed-in users. */
  accountNav: {
    dashboard: { title: "Dashboard", href: "/dashboard" },
    admin: { title: "Admin", href: "/admin" },
  } satisfies Record<string, NavItem>,
};

/** Account links a user should see, based on their role (UI only). */
export function accountLinksFor(role: "USER" | "ADMIN"): NavItem[] {
  const { dashboard, admin } = siteConfig.accountNav;
  return role === "ADMIN" ? [dashboard, admin] : [dashboard];
}
