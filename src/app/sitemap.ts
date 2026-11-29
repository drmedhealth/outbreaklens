import type { MetadataRoute } from "next";

import { SITE } from "@/lib/config/site";
import { STATES } from "@/lib/data/states";

export const dynamic = "force-static";

const PAGES = [
  "",
  "/explore",
  "/compare",
  "/embed",
  "/about-data",
  "/privacy",
  "/terms",
  "/support",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES.map((p) => ({ url: `${SITE.url}${p}/`, changeFrequency: "weekly" as const })),
    ...STATES.map((s) => ({
      url: `${SITE.url}/state/${s.code.toLowerCase()}/`,
      changeFrequency: "weekly" as const,
    })),
  ];
}
