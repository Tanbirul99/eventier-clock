/** Production URL on Vercel, localhost during development. */
const url = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const siteConfig = {
  name: "Eventier Clock",
  url,
  description:
    "Discover upcoming events and book tickets in seconds. Concerts, conferences, workshops and more.",
  mainNav: [
    { title: "Home", href: "/" },
    { title: "Events", href: "/events" },
  ],
  authNav: {
    login: { title: "Log in", href: "/login" },
    register: { title: "Sign up", href: "/register" },
  },
} as const;

export type NavItem = (typeof siteConfig.mainNav)[number];
