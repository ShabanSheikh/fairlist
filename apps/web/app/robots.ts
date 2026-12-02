import type { MetadataRoute } from "next";
import { appBaseUrl } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  const base = appBaseUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/operator", "/api"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}