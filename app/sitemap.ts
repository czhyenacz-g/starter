import type { MetadataRoute } from "next";

const SITE_URL = "https://PROJECT_DOMAIN";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1.0,
    },
  ];
}
