import {
  Briefcase,
  Laptop,
  type LucideIcon,
  Music,
  Palette,
  Trophy,
  UtensilsCrossed,
} from "lucide-react";

import { EventCategory } from "@/generated/prisma/enums";

export type CategoryInfo = {
  value: EventCategory;
  /** Lowercase value used in URLs, e.g. `?category=music`. */
  slug: string;
  label: string;
  description: string;
  icon: LucideIcon;
};

export const CATEGORIES: readonly CategoryInfo[] = [
  {
    value: EventCategory.MUSIC,
    slug: "music",
    label: "Music",
    description: "Concerts, gigs and live sessions",
    icon: Music,
  },
  {
    value: EventCategory.TECH,
    slug: "tech",
    label: "Tech",
    description: "Conferences, meetups and talks",
    icon: Laptop,
  },
  {
    value: EventCategory.BUSINESS,
    slug: "business",
    label: "Business",
    description: "Workshops, pitches and networking",
    icon: Briefcase,
  },
  {
    value: EventCategory.ARTS,
    slug: "arts",
    label: "Arts",
    description: "Exhibitions, theatre and comedy",
    icon: Palette,
  },
  {
    value: EventCategory.SPORTS,
    slug: "sports",
    label: "Sports",
    description: "Races, clinics and matches",
    icon: Trophy,
  },
  {
    value: EventCategory.FOOD,
    slug: "food",
    label: "Food & Drink",
    description: "Festivals, tastings and pop-ups",
    icon: UtensilsCrossed,
  },
];

const byValue = new Map(CATEGORIES.map((c) => [c.value, c]));
const bySlug = new Map(CATEGORIES.map((c) => [c.slug, c]));

export function getCategory(value: EventCategory): CategoryInfo {
  const category = byValue.get(value);
  if (!category) throw new Error(`Unknown event category: ${value}`);
  return category;
}

export function getCategoryBySlug(slug: string): CategoryInfo | undefined {
  return bySlug.get(slug.toLowerCase());
}
