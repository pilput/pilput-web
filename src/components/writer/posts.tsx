"use client";

import { Paginate } from "@/components/common/Paginate";
import { pageSearchFromIndex, parseBlogPageQueryParam, postsPerPage } from "@/lib/blog-feed-data";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { apiClient } from "@/utils/fetch";
import { useCallback, useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Post } from "@/types/post";
import { FileText } from "lucide-react";
import { FeaturedPostCard, PostRowCard } from "./WriterPostCards";

interface AuthorPostsResponse {
  data: Post[];
  meta?: { total_items: number };
  total?: number;
}

function Posts(props: {
  username: string;
  /** When false, only the list / empty state is shown (parent provides section title). */
  showHeading?: boolean;
  /** Called with the posts of the current page once they load. */
  onPostsLoaded?: (posts: Post[]) => void;
}) {
  const { onPostsLoaded } = props;
  const showHeading = props.showHeading !== false;
  const [posts, setposts] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPage = parseBlogPageQueryParam(searchParams.get("page"));

  const handlePageChange = useCallback(
    (page: number) => {
      const params = new URLSearchParams(searchParams.toString());
      if (page > 0) params.set("page", String(page + 1));
      else params.delete("page");
      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [pathname, router, searchParams],
  );

  // Paginate's default href is 0-based, but `?page=` is read as 1-based, so
  // new-tab / copied links need the 1-based form.
  const getPageHref = useCallback((pageIndex: number) => {
    const page = pageSearchFromIndex(pageIndex);
    return page ? `?page=${page}` : "?";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function getPosts() {
      try {
        setLoading(true);
        const { data } = await apiClient.get<AuthorPostsResponse>(
          `/api/posts/username/${encodeURIComponent(props.username)}`,
          {
            params: {
              limit: postsPerPage,
              offset: currentPage * postsPerPage,
            },
          },
        );

        if (!cancelled) {
          const list = data?.data || [];
          setposts(list);
          onPostsLoaded?.(list);
          const totalItems = data?.meta?.total_items ?? data?.total;
          setTotal(
            typeof totalItems === "number" ? totalItems : list.length,
          );
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Error fetching author posts:", error);
          setposts([]);
          setTotal(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    getPosts();

    return () => {
      cancelled = true;
    };
  }, [props.username, currentPage, onPostsLoaded]);

  const postCount = total > 0 ? total : posts.length;

  const header = (
    <div className="flex items-center justify-between gap-4">
      {showHeading ? (
        <h2 className="text-xl font-bold tracking-tight text-foreground">
          Latest writing
        </h2>
      ) : (
        <span className="sr-only">Posts</span>
      )}
      <span className="ml-auto rounded-full border border-border/70 bg-muted/50 px-3 py-1 text-xs font-semibold text-muted-foreground">
        {loading
          ? "Loading posts..."
          : `${postCount.toLocaleString()} ${postCount === 1 ? "post" : "posts"}`}
      </span>
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-5">
        {header}
        {currentPage === 0 && <Skeleton className="aspect-16/7 rounded-2xl" />}
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="flex gap-5 rounded-2xl border border-border/70 p-5 sm:p-6"
          >
            <div className="flex flex-1 flex-col gap-3">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="hidden aspect-3/2 w-44 rounded-xl sm:block md:w-52" />
          </div>
        ))}
      </div>
    );
  }

  // The newest post gets the large card, but only on the first page.
  const [featured, ...rest] = currentPage === 0 ? posts : [undefined, ...posts];

  return (
    <div className="space-y-5">
      {header}

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border py-16 text-center">
          <FileText
            className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50"
            strokeWidth={1.5}
            aria-hidden
          />
          <h3 className="mb-2 text-lg font-medium text-foreground">
            No posts yet
          </h3>
          <p className="text-muted-foreground">
            This writer hasn&apos;t published any posts yet.
          </p>
        </div>
      ) : (
        <>
          {featured && <FeaturedPostCard post={featured} />}
          {rest.map((post) => post && <PostRowCard key={post.id} post={post} />)}
          {total > postsPerPage && (
            <div className="flex justify-center pt-4">
              <Paginate
                currentPage={currentPage}
                total={total}
                limit={postsPerPage}
                offset={currentPage * postsPerPage}
                prev={() => handlePageChange(Math.max(0, currentPage - 1))}
                next={() =>
                  handlePageChange(
                    Math.min(
                      Math.ceil(total / postsPerPage) - 1,
                      currentPage + 1,
                    ),
                  )
                }
                goToPage={(page) => handlePageChange(page)}
                getPageHref={getPageHref}
                length={posts.length}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Posts;
