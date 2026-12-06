export const siteConfig = {
  name: "Eventier Clock",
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
