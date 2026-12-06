import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";

/** Keep crawlers on public pages; account and admin areas need a login anyway. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/dashboard", "/bookings", "/api", "/auth"],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
