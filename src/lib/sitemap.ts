import { connection } from "next/server";

/** One `<url>` of a sitemap, rendered by the `sitemap.xml/route.ts` handlers. */
export type SitemapEntry = {
  url: string;
  lastModified?: Date;
  changeFrequency?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: number;
};

export const SITEMAP_REVALIDATE_SECONDS = 3600; // 1 hour

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sitemapResponse(entries: SitemapEntry[]): Response {
  const urls = entries
    .map((entry) =>
      [
        "  <url>",
        `    <loc>${escapeXml(entry.url)}</loc>`,
        entry.lastModified && !Number.isNaN(entry.lastModified.getTime())
          ? `    <lastmod>${entry.lastModified.toISOString()}</lastmod>`
          : null,
        entry.changeFrequency ? `    <changefreq>${entry.changeFrequency}</changefreq>` : null,
        entry.priority !== undefined ? `    <priority>${entry.priority}</priority>` : null,
        "  </url>",
      ]
        .filter(Boolean)
        .join("\n"),
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": `public, max-age=${SITEMAP_REVALIDATE_SECONDS}`,
    },
  });
}

/**
 * Builds and renders a sitemap. When `build` throws, answers an uncacheable 503
 * so crawlers keep their last good copy instead of caching an empty sitemap.
 */
export async function serveSitemap(
  name: string,
  build: () => SitemapEntry[] | Promise<SitemapEntry[]>,
): Promise<Response> {
  // Render per request: prerendering would bake a build-time 503 into the cache.
  // API responses are still cached through `fetch`'s `revalidate`.
  await connection();

  try {
    return sitemapResponse(await build());
  } catch (error) {
    console.error(`Error generating ${name} sitemap:`, error);
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": "300",
      },
    });
  }
}
