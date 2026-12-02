import type { MetadataRoute } from "next";
import {
  listSitemapJobs,
  listSitemapCountries,
  listSitemapCategories,
} from "@/lib/jobs";
import { appBaseUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appBaseUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/search`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${base}/privacy`, changeFrequency: "monthly", priority: 0.3 },
  ];

  try {
    const [jobs, countries, categories] = await Promise.all([
      listSitemapJobs(),
      listSitemapCountries(),
      listSitemapCategories(),
    ]);

    return [
      ...staticRoutes,
      ...jobs.map((j) => ({
        url: `${base}/jobs/${j.id}`,
        lastModified: j.updated_at,
        changeFrequency: "daily" as const,
        priority: 0.7,
      })),
      ...countries.map((code) => ({
        url: `${base}/countries/${code.toLowerCase()}`,
        changeFrequency: "weekly" as const,
        priority: 0.5,
      })),
      ...categories.map((slug) => ({
        url: `${base}/categories/${encodeURIComponent(slug)}`,
        changeFrequency: "weekly" as const,
        priority: 0.5,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}