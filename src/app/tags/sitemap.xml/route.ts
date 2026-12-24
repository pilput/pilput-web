import { serveSitemap, SITEMAP_REVALIDATE_SECONDS, type SitemapEntry } from "@/lib/sitemap";
import { Config } from "@/utils/getConfig";

// Constants
const TAG_CHANGE_FREQUENCY = "weekly" as const;
const TAG_PRIORITY = 0.6;

interface TagSitemapItem {
  name: string;
  created_at?: string;
}

interface TagsResponse {
  data?: TagSitemapItem[];
}

async function buildSitemap(): Promise<SitemapEntry[]> {
  const response = await fetch(`${Config.apibaseurl}/api/tags/sitemap`, {
    next: { revalidate: SITEMAP_REVALIDATE_SECONDS },
  });

  if (!response.ok) {
    throw new Error(`Tags sitemap fetch failed with status: ${response.status}`);
  }

  const tagsResponse: TagsResponse = await response.json();
  if (!Array.isArray(tagsResponse.data)) {
    throw new Error("Unexpected tags sitemap response");
  }
  const tags = tagsResponse.data;

  return tags
    .filter((tag): tag is TagSitemapItem => Boolean(tag.name))
    .map((tag) => ({
      url: `${Config.mainbaseurl}/tags/${encodeURIComponent(tag.name)}`,
      lastModified: tag.created_at ? new Date(tag.created_at) : new Date(),
      changeFrequency: TAG_CHANGE_FREQUENCY,
      priority: TAG_PRIORITY,
    }));
}

export async function GET() {
  return serveSitemap("tags", buildSitemap);
}
