import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { getUpcomingEventSlugs } from "@/lib/events/queries";

/** Public pages only: the home page, the event listing and upcoming events. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await getUpcomingEventSlugs();
  return [
    { url: siteConfig.url, changeFrequency: "daily", priority: 1 },
    {
      url: `${siteConfig.url}/events`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...slugs.map((slug) => ({
      url: `${siteConfig.url}/events/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
