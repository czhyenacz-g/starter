import type { MetadataRoute } from "next";
import { mcpConfig } from "@/lib/mcp/config";
import { isPublic } from "@/lib/mcp/core";
import { mcpTools } from "@/lib/mcp/tools";

const SITE_URL = "https://PROJECT_DOMAIN";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    ...(isPublic(mcpConfig, mcpTools) ? [{ url: `${SITE_URL}/mcp`, changeFrequency: "monthly" as const, priority: 0.4 }] : []),
  ];
}
