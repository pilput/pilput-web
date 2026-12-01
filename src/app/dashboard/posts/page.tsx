"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { postsStore } from "@/stores/posts-store";
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import ActionComponent from "@/components/post/dashboard/action";
import { format } from "date-fns";
import { Input } from "@/components/ui/input";
import { Search, Plus, Eye, Bookmark, FileSearch, RotateCcw, FileText, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiClient } from "@/utils/fetch";
import { getToken } from "@/utils/Auth";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Paginate } from "@/components/common/Paginate";
import {
  pageIndexFromSearch,
  pageSearchFromIndex,
  searchHref,
  validateDashboardPostsSearch,
} from "@/lib/blog-feed-data";

export default function PostsPage() {
  return (
    <Suspense fallback={<div className="w-full animate-pulse" />}>
      <Posts />
    </Suspense>
  );
}

function Posts() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = validateDashboardPostsSearch(Object.fromEntries(useSearchParams()));
  const urlPage = pageIndexFromSearch(searchParams.page);
  const urlQ = searchParams.q ?? "";
  const urlStatus = searchParams.status ?? "all";
  const skipUrlSyncFromRouter = useRef(false);

  const limit = 15;
  const [offset, setOffset] = useState(() => urlPage * limit);
  const [search, setSearch] = useState(() => urlQ);
  const debouncedSearch = useDebouncedValue(search, 300);
  const [status, setStatus] = useState(() => urlStatus);
  const poststore = postsStore();
  const { fetch: fetchPosts } = poststore;
  const currentPage = Math.floor(offset / limit) + 1;
  const currentPageIndex = currentPage - 1;
  // Tab counts for the current search. Bumped after a row action so they stay in sync.
  const [counts, setCounts] = useState<Record<"all" | "published" | "draft" | "hidden", number> | null>(null);
  const [countsKey, setCountsKey] = useState(0);

  const replacePostsQuery = useCallback(
    (pageIndex: number, q: string, st: string) => {
      router.replace(searchHref(pathname, {
          page: pageSearchFromIndex(pageIndex),
          q: q.trim() || undefined,
          status: st === "published" || st === "draft" || st === "hidden" ? st : undefined,
        }), { scroll: false });
    },
    [pathname, router]
  );

  useLayoutEffect(() => {
    if (skipUrlSyncFromRouter.current) {
      skipUrlSyncFromRouter.current = false;
      return;
    }
    setOffset(urlPage * limit);
    setSearch(urlQ);
    setStatus(urlStatus);
  }, [urlPage, urlQ, urlStatus, limit]);

  useEffect(() => {
    const sq = search.trim();
    if (urlPage === currentPageIndex && (urlQ ?? "") === sq && urlStatus === status) return;
    skipUrlSyncFromRouter.current = true;
    replacePostsQuery(currentPageIndex, search, status);
  }, [currentPageIndex, search, status, replacePostsQuery, urlPage, urlQ, urlStatus]);

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setOffset(0);
  }, []);

  const handleStatusChange = useCallback((value: string) => {
    setStatus(value);
    setOffset(0);
  }, []);

  const getPageHref = useCallback(
    (pageIndex: number) => {
      const params = new URLSearchParams();
      if (pageIndex > 0) params.set("page", String(pageIndex + 1));
      const sq = search.trim();
      if (sq) params.set("q", sq);
      if (status !== "all") params.set("status", status);
      const qs = params.toString();
      return qs ? `?${qs}` : pathname;
    },
    [search, status, pathname]
  );

  // "Published" leaves out posts a moderator hid; those have their own tab.
  const publishedFilter =
    status === "published" ? true : status === "draft" ? false : undefined;
  const hiddenFilter = status === "hidden" ? true : status === "published" ? false : undefined;

  // Tracks the previous search/status filters so we can detect a filter
  // change within the fetch effect below and fetch from offset 0 right away
  // instead of fetching a stale page first.
  const prevFiltersRef = useRef({ search: debouncedSearch, status });

  useEffect(() => {
    const filtersChanged =
      prevFiltersRef.current.search !== debouncedSearch ||
      prevFiltersRef.current.status !== status;
    prevFiltersRef.current = { search: debouncedSearch, status };

    const effectiveOffset = filtersChanged ? 0 : offset;
    if (filtersChanged && offset !== 0) {
      setOffset(0);
    }

    fetchPosts(
      limit,
      effectiveOffset,
      debouncedSearch || undefined,
      publishedFilter,
      hiddenFilter
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset, debouncedSearch, status, fetchPosts, limit]);

  useEffect(() => {
    let ignore = false;
    async function loadCounts() {
      try {
        // limit=1: only meta.total_items is read. Filters match the tab filters below.
        const filters = [
          {},
          { published: true, hidden: false },
          { published: false },
          { hidden: true },
        ];
        const [all, published, draft, hidden] = await Promise.all(
          filters.map((filter) =>
            apiClient.get<{ meta?: { total_items: number } }>("/api/posts/me", {
              params: { limit: 1, offset: 0, search: debouncedSearch || undefined, ...filter },
              headers: { Authorization: `Bearer ${getToken()}` },
            }),
          ),
        );
        if (ignore) return;
        const total = (res: typeof all) => res.data?.meta?.total_items ?? 0;
        setCounts({
          all: total(all),
          published: total(published),
          draft: total(draft),
          hidden: total(hidden),
        });
      } catch {
        // The table shows load errors; the tabs just fall back to plain labels.
        if (!ignore) setCounts(null);
      }
    }
    loadCounts();
    return () => {
      ignore = true;
    };
  }, [debouncedSearch, countsKey]);

  function changeOffset(newOffset: number) {
    if (newOffset >= 0 && newOffset < poststore.total) {
      setOffset(newOffset);
    }
  }

  const refetchPosts = () => {
    poststore.fetch(limit, offset, debouncedSearch || undefined, publishedFilter, hiddenFilter);
    setCountsKey((k) => k + 1);
  };

  const filteredPosts = poststore.posts;
  const isLoading = poststore.loading;
  const hasError = poststore.error;
  const hasActiveFilter = debouncedSearch !== "" || status !== "all";

  // State changes are pushed to the URL by the sync effect above.
  function clearFilters() {
    setSearch("");
    setStatus("all");
    setOffset(0);
  }

  const totalLabel = `${poststore.total.toLocaleString()} ${poststore.total === 1 ? "post" : "posts"}`;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Page header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Posts</h1>
          <p className="text-sm text-muted-foreground">
            Create, edit, and organize your articles and drafts.
          </p>
        </div>
        <Button
          nativeButton={false}
          className="h-10 cursor-pointer self-start sm:self-auto"
          render={
            <Link href="/dashboard/posts/create">
              <Plus className="size-4" aria-hidden />
              New post
            </Link>
          }
        />
      </header>

      <Card className="gap-0 rounded-xl py-0">
        <CardHeader className="border-b border-border py-4">
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                aria-label="Search posts"
                placeholder="Search posts by title…"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="h-10 pl-9"
              />
            </div>
            <Tabs value={status} onValueChange={(value) => handleStatusChange(String(value))}>
              <TabsList aria-label="Filter by status" className="h-10 w-full sm:w-fit">
                {(
                  [
                    { value: "all", label: "All", count: counts?.all ?? null },
                    { value: "published", label: "Published", count: counts?.published ?? null },
                    { value: "draft", label: "Drafts", count: counts?.draft ?? null },
                    { value: "hidden", label: "Hidden", count: counts?.hidden ?? null },
                  ] as const
                ).map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="cursor-pointer gap-1.5 px-3">
                    {tab.label}
                    {tab.count !== null && (
                      <span className="tabular-nums text-muted-foreground">{tab.count.toLocaleString()}</span>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            {hasActiveFilter && (
              <Button
                variant="ghost"
                onClick={clearFilters}
                className="h-10 cursor-pointer text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
                Clear
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="px-0 py-0">
          <div className="overflow-x-auto">
            <TooltipProvider>
              <Table className="min-w-[760px]">
                <TableCaption className="sr-only">
                  Your posts, page {currentPage}. {totalLabel} in total.
                </TableCaption>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead className="w-12 pl-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">#</TableHead>
                    <TableHead className="min-w-[240px] text-xs font-medium uppercase tracking-wide text-muted-foreground">Title</TableHead>
                    <TableHead className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Status</TableHead>
                    <TableHead className="hidden text-xs font-medium uppercase tracking-wide text-muted-foreground lg:table-cell">Created</TableHead>
                    <TableHead className="hidden text-xs font-medium uppercase tracking-wide text-muted-foreground lg:table-cell">Updated</TableHead>
                    <TableHead className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="size-3.5" aria-hidden />
                        Views
                      </span>
                    </TableHead>
                    <TableHead className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Bookmark className="size-3.5" aria-hidden />
                        Saves
                      </span>
                    </TableHead>
                    <TableHead className="w-14 pr-4 text-right">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody aria-busy={isLoading}>
                  {isLoading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                      <TableRow key={i} className="h-[61px]">
                        <TableCell className="pl-4"><Skeleton className="h-4 w-5" /></TableCell>
                        <TableCell>
                          <div className="space-y-1.5">
                            <Skeleton className="h-4 w-[240px]" />
                            <Skeleton className="h-3 w-[140px]" />
                          </div>
                        </TableCell>
                        <TableCell><Skeleton className="h-5 w-[72px] rounded-full" /></TableCell>
                        <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                        <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                        <TableCell><Skeleton className="ml-auto h-4 w-10" /></TableCell>
                        <TableCell><Skeleton className="ml-auto h-4 w-8" /></TableCell>
                        <TableCell className="pr-4"><Skeleton className="ml-auto size-10 rounded-md" /></TableCell>
                      </TableRow>
                    ))
                  ) : hasError ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={8} className="py-4">
                        <div role="alert">
                          <EmptyState
                            icon={RotateCcw}
                            title="Couldn't load your posts"
                            description="Something went wrong while fetching your posts. Check your connection and try again."
                            actions={[{ label: "Retry", onClick: refetchPosts }]}
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : filteredPosts.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={8} className="py-4">
                        <EmptyState
                          icon={hasActiveFilter ? FileSearch : FileText}
                          title={hasActiveFilter ? "No posts match your filters" : "No posts yet"}
                          description={
                            hasActiveFilter
                              ? "Try a different keyword or status filter."
                              : "Write your first article to get started."
                          }
                          actions={
                            hasActiveFilter
                              ? [
                                  { label: "Clear filters", variant: "outline", onClick: clearFilters },
                                  { label: "New post", href: "/dashboard/posts/create" },
                                ]
                              : [{ label: "New post", href: "/dashboard/posts/create" }]
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredPosts.map((post, index) => (
                      <TableRow key={post.id} className="group">
                        <TableCell className="pl-4 text-xs tabular-nums text-muted-foreground">
                          {offset + index + 1}
                        </TableCell>
                        <TableCell className="max-w-0 min-w-[240px]">
                          <Link
                            href={`/dashboard/posts/edit/${post.id}`}
                            title={post.title ?? undefined}
                            className="block truncate rounded-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                          >
                            {post.title || "Untitled post"}
                          </Link>
                          <span className="block truncate font-mono text-xs text-muted-foreground" title={`/${post.slug}`}>
                            /{post.slug}
                          </span>
                        </TableCell>
                        <TableCell>
                          {post.hidden_at ? (
                            <Tooltip>
                              <TooltipTrigger
                                render={
                                  <Badge variant="destructive" tabIndex={0} className="cursor-help">
                                    Hidden
                                  </Badge>
                                }
                              />
                              <TooltipContent>
                                <p className="max-w-[260px]">
                                  A moderator hid this post after reports. It is not visible to readers.
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          ) : post.published ? (
                            <Badge variant="outline" className="gap-1.5 border-primary/30 bg-primary/10 text-primary">
                              <span className="size-1.5 rounded-full bg-primary" aria-hidden />
                              Published
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="gap-1.5 border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                            >
                              <span className="size-1.5 rounded-full bg-amber-500" aria-hidden />
                              Draft
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground lg:table-cell">
                          {post.created_at ? format(new Date(post.created_at), "MMM d, yyyy") : "—"}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground lg:table-cell">
                          {post.updated_at ? format(new Date(post.updated_at), "MMM d, yyyy") : "—"}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {(post.view_count ?? 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {(post.bookmark_count ?? 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="pr-4 text-right">
                          <ActionComponent post={post} refetchPosts={refetchPosts} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TooltipProvider>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row">
            <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
              {poststore.total === 0 ? (
                "No posts found"
              ) : (
                <>
                  Showing <span className="font-medium text-foreground">{offset + 1}</span>–
                  <span className="font-medium text-foreground">
                    {Math.min(offset + limit, poststore.total)}
                  </span>{" "}
                  of <span className="font-medium text-foreground">{poststore.total.toLocaleString()}</span>
                </>
              )}
            </p>
            <Paginate
              prev={() => changeOffset(offset - limit)}
              next={() => changeOffset(offset + limit)}
              goToPage={(page: number) => changeOffset(page * limit)}
              limit={limit}
              offset={offset}
              total={poststore.total}
              length={poststore.posts.length}
              currentPage={currentPage - 1}
              getPageHref={getPageHref}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
