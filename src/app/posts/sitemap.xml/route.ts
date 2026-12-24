import { serveSitemap, SITEMAP_REVALIDATE_SECONDS, type SitemapEntry } from "@/lib/sitemap";
import { Config } from "@/utils/getConfig";

// Constants
const POST_CHANGE_FREQUENCY = "weekly" as const;
const POST_PRIORITY = 0.7;

interface PostSitemapItem {
  slug: string;
  username: string;
  updated_at?: string;
  created_at?: string;
}

interface PostsResponse {
  data?: PostSitemapItem[];
}

async function buildSitemap(): Promise<SitemapEntry[]> {
  const response = await fetch(`${Config.apibaseurl}/api/posts/sitemap`, {
    next: { revalidate: SITEMAP_REVALIDATE_SECONDS },
  });

  if (!response.ok) {
    throw new Error(`Sitemap fetch failed with status: ${response.status}`);
  }

  const postsResponse: PostsResponse = await response.json();
  if (!Array.isArray(postsResponse.data)) {
    throw new Error("Unexpected posts sitemap response");
  }
  const posts = postsResponse.data;

  return posts
    .filter((post): post is PostSitemapItem => 
      Boolean(post.username && post.slug)
    )
    .map((post) => ({
      url: `${Config.mainbaseurl}/${post.username}/${post.slug}`,
      lastModified: post.updated_at
        ? new Date(post.updated_at)
        : post.created_at
          ? new Date(post.created_at)
          : new Date(),
      changeFrequency: POST_CHANGE_FREQUENCY,
      priority: POST_PRIORITY,
    }));
}

export async function GET() {
  return serveSitemap("posts", buildSitemap);
}
