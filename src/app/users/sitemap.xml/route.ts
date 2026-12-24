import { serveSitemap, SITEMAP_REVALIDATE_SECONDS, type SitemapEntry } from "@/lib/sitemap";
import { Config } from "@/utils/getConfig";

// Constants
const WRITER_CHANGE_FREQUENCY = "weekly" as const;
const WRITER_PRIORITY = 0.6;

interface WriterSitemapItem {
  username: string;
  updated_at?: string;
  created_at?: string;
}

interface WritersResponse {
  data?: WriterSitemapItem[];
}

async function buildSitemap(): Promise<SitemapEntry[]> {
  const response = await fetch(`${Config.apibaseurl}/api/users/sitemap`, {
    next: { revalidate: SITEMAP_REVALIDATE_SECONDS },
  });

  if (!response.ok) {
    throw new Error(`Writers sitemap fetch failed with status: ${response.status}`);
  }

  const writersResponse: WritersResponse = await response.json();
  if (!Array.isArray(writersResponse.data)) {
    throw new Error("Unexpected users sitemap response");
  }
  const writers = writersResponse.data;

  return writers
    .filter((writer): writer is WriterSitemapItem => Boolean(writer.username))
    .map((writer) => ({
      url: `${Config.mainbaseurl}/${encodeURIComponent(writer.username)}`,
      lastModified: writer.updated_at
        ? new Date(writer.updated_at)
        : writer.created_at
          ? new Date(writer.created_at)
          : new Date(),
      changeFrequency: WRITER_CHANGE_FREQUENCY,
      priority: WRITER_PRIORITY,
    }));
}

export async function GET() {
  return serveSitemap("users", buildSitemap);
}
