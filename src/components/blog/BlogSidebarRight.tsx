"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Hash, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/utils/fetch";
import type { Post } from "@/types/post";

interface BlogSidebarRightProps {
  trendingTags: string[];
}

const BlogSidebarRight = ({ trendingTags }: BlogSidebarRightProps) => {
  const [trendingPosts, setTrendingPosts] = useState<Post[]>([]);
  const [isTrendingLoading, setIsTrendingLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function fetchTrendingPosts() {
      setIsTrendingLoading(true);
      try {
        const { data } = await apiClient.get("/api/posts/trending", {
          params: { limit: 5 },
        });
        if (!cancelled && data?.data) {
          setTrendingPosts(data.data);
        }
      } catch (error) {
        console.error("Error fetching trending posts:", error);
        if (!cancelled) toast.error("Error loading trending posts");
      } finally {
        if (!cancelled) setIsTrendingLoading(false);
      }
    }
    fetchTrendingPosts();
    return () => {
      cancelled = true;
    };
  }, []);

  const tags = Array.isArray(trendingTags) ? trendingTags.slice(0, 10) : [];

  return (
    <aside className="lg:w-80 w-full shrink-0" aria-label="Trending">
      <div className="sticky top-24 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <TrendingUp className="size-4.5 text-foreground" aria-hidden="true" />
              Trending stories
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isTrendingLoading ? (
              <ol className="space-y-4" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <Skeleton className="size-7 rounded-full" />
                    <div className="flex flex-1 flex-col gap-1.5">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-1/3" />
                    </div>
                  </li>
                ))}
              </ol>
            ) : trendingPosts.length > 0 ? (
              <ol className="space-y-1">
                {trendingPosts.filter(Boolean).map((post, index) => (
                  <li key={post.id}>
                    <Link
                      href={`/${post.user?.username || "anonymous"}/${post.slug || ""}`}
                      className="group -mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors duration-200 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {index + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium leading-snug text-foreground group-hover:text-primary transition-colors line-clamp-2">
                          {post.title || "Untitled"}
                        </span>
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          {(post.view_count ?? 0).toLocaleString()} views
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">No trending stories yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-bold">
              <Hash className="size-4.5 text-foreground" aria-hidden="true" />
              Popular topics
            </CardTitle>
          </CardHeader>
          <CardContent>
            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/tags/${encodeURIComponent(tag)}`}
                    className="inline-flex min-h-8 items-center rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-foreground transition-colors duration-200 hover:border-primary/20 hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No popular topics yet</p>
            )}
          </CardContent>
        </Card>
      </div>
    </aside>
  );
};

export default BlogSidebarRight;
