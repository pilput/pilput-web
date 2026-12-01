"use client";

import { useRouter } from "next/navigation";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Eye, Heart, Loader2, Plus, RefreshCw, Search, SearchX, Tag as TagIcon, TrendingUp, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { formatDistanceToNow } from "date-fns";
import { zodResolver } from "@hookform/resolvers/zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getToken, RemoveToken } from "@/utils/Auth";
import { apiClient, isHttpError } from "@/utils/fetch";
import type { Tags } from "@/types/post";
import type { TagPerformance } from "@/types/report";
import TagActionComponent from "@/components/tag/action";
import { EmptyState } from "@/components/common/EmptyState";
import { tagSchema, type TagFormData } from "@/lib/validation";

interface TrendingTag {
  id: number;
  name: string;
  total_views: number;
  total_likes: number;
  trending_score: number;
}

function extractErrorMessage(error: unknown, fallback: string): string {
  if (isHttpError(error)) {
    const msg = (error.response?.data as { message?: string })?.message;
    if (msg) return msg;
  }
  return fallback;
}

export default function ManageTags() {
  const router = useRouter();
  const [tags, setTags] = useState<Tags[]>([]);
  const [trending, setTrending] = useState<TrendingTag[]>([]);
  // Usage per tag (published posts only). Admin-only and capped at 100 rows by the API,
  // so a tag missing here has no published posts or falls outside the top 100.
  const [tagStats, setTagStats] = useState<Map<number, TagPerformance> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loadError, setLoadError] = useState(false);

  const createForm = useForm<TagFormData>({
    resolver: zodResolver(tagSchema),
    defaultValues: { name: "" },
  });

  const filteredTags = useMemo(() => {
    if (!search) return tags;
    const q = search.toLowerCase();
    return tags.filter((tag) => tag.name.toLowerCase().includes(q));
  }, [tags, search]);

  const handleAuthError = useCallback((error: unknown): boolean => {
    if (isHttpError(error)) {
      if (error.response?.status === 401) {
        RemoveToken();
        router.push("/login");
        return true;
      }
      if (error.response?.status === 403) {
        router.push("/forbidden");
        return true;
      }
    }
    return false;
  }, [router]);

  const fetchTags = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data: response } = await apiClient.get<{
        success: boolean;
        data?: Tags[];
      }>("/api/tags");
      if (response.success && Array.isArray(response.data)) {
        setTags(response.data);
        setLoadError(false);
      } else {
        toast.error("Cannot connect to server");
        setLoadError(true);
      }
    } catch (error) {
      if (handleAuthError(error)) return;
      toast.error("Failed to load tags");
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [handleAuthError]);

  useEffect(() => {
    let ignore = false;

    async function loadInitialData() {
      try {
        const [tagsRes, trendingRes, statsRes] = await Promise.allSettled([
          apiClient.get<{ success: boolean; data?: Tags[] }>("/api/tags"),
          apiClient.get<{ success: boolean; data?: TrendingTag[] }>("/api/tags/trending"),
          apiClient.get<{ success: boolean; data?: TagPerformance[] }>("/api/tags/stats", {
            params: { limit: 100 },
            headers: { Authorization: `Bearer ${getToken()}` },
          }),
        ]);
        if (ignore) return;
        if (tagsRes.status === "fulfilled" && tagsRes.value.data?.data) {
          setTags(tagsRes.value.data.data);
        } else if (tagsRes.status === "rejected") {
          if (!handleAuthError(tagsRes.reason)) {
            toast.error("Failed to load tags");
            setLoadError(true);
          }
        }
        if (trendingRes.status === "fulfilled" && trendingRes.value.data?.data) {
          setTrending(trendingRes.value.data.data);
        }
        // Usage columns are supplementary; a failure leaves them as "—" instead of blocking the table.
        if (statsRes.status === "fulfilled" && statsRes.value.data?.data) {
          setTagStats(new Map(statsRes.value.data.data.map((row) => [row.id, row])));
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadInitialData();

    return () => {
      ignore = true;
    };
  }, [handleAuthError]);

  function closeModal() {
    setModalOpen(false);
    createForm.reset();
  }

  async function submitCreateTag(data: TagFormData) {
    setIsCreating(true);
    const toastId = toast.loading("Creating tag...");
    try {
      await apiClient.post(
        "/api/tags",
        { name: data.name },
        {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        }
      );
      toast.success("Tag created successfully", { id: toastId });
      closeModal();
      fetchTags();
    } catch (error) {
      if (handleAuthError(error)) return;
      toast.error(extractErrorMessage(error, "Failed to create tag"), {
        id: toastId,
      });
    } finally {
      setIsCreating(false);
    }
  }

  const kpis = [
    {
      title: "Total tags",
      value: tags.length,
      helper: "Available to all authors",
      icon: TagIcon,
      tone: "text-primary bg-primary/10",
    },
    {
      title: "Trending",
      value: trending.length,
      helper: "Ranked by views and likes",
      icon: TrendingUp,
      tone: "text-chart-5 bg-chart-5/10",
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Page header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Tags</h1>
          <p className="text-sm text-muted-foreground">
            Manage the tags used to categorize posts across the platform.
          </p>
        </div>
        <Dialog
          open={modalOpen}
          onOpenChange={(open) => {
            if (open) setModalOpen(true);
            else if (!isCreating) closeModal();
          }}
        >
          <DialogTrigger
            render={
              <Button className="h-10 cursor-pointer self-start sm:self-auto">
                <Plus className="size-4" aria-hidden />
                New tag
              </Button>
            }
          />
          <DialogContent className="max-w-[95vw] sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create tag</DialogTitle>
              <DialogDescription>
                Add a new tag that authors can attach to their posts.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={createForm.handleSubmit(submitCreateTag)}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-2">
                <Label htmlFor="tag-name">Name</Label>
                <Input
                  id="tag-name"
                  {...createForm.register("name")}
                  placeholder="e.g. technology"
                  maxLength={30}
                  autoFocus
                  className="h-10"
                  aria-invalid={createForm.formState.errors.name ? true : undefined}
                  aria-describedby={createForm.formState.errors.name ? "tag-name-error" : undefined}
                />
                {createForm.formState.errors.name && (
                  <p id="tag-name-error" role="alert" className="text-sm text-destructive">
                    {createForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <DialogFooter>
                <Button
                  variant="outline"
                  type="button"
                  onClick={closeModal}
                  disabled={isCreating}
                  className="h-10 cursor-pointer"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating} className="h-10 cursor-pointer">
                  {isCreating && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
                  {isCreating ? "Creating…" : "Create tag"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </header>

      {loadError && !isLoading && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <p className="text-foreground">
              We couldn&apos;t load tags. Check your connection and try again.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="cursor-pointer self-start sm:self-auto"
            onClick={() => void fetchTags()}
          >
            <RefreshCw className="size-3.5" aria-hidden />
            Retry
          </Button>
        </div>
      )}

      {/* KPI row */}
      <section aria-labelledby="tags-kpi-heading">
        <h2 id="tags-kpi-heading" className="sr-only">
          Tag metrics
        </h2>
        <ul className="grid grid-cols-2 gap-3 lg:gap-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <li
                key={kpi.title}
                className="flex min-h-[124px] flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground sm:text-sm">
                    {kpi.title}
                  </span>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${kpi.tone}`}>
                    <Icon className="size-4" aria-hidden />
                  </span>
                </div>
                <div className="space-y-1">
                  {isLoading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : (
                    <p className="text-2xl font-bold leading-8 tracking-tight tabular-nums text-foreground sm:text-[1.75rem]">
                      {kpi.value.toLocaleString()}
                    </p>
                  )}
                  <p className="truncate text-xs text-muted-foreground">{kpi.helper}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Trending tags */}
      {trending.length > 0 && (
        <Card className="gap-0 rounded-xl py-0">
          <CardHeader className="border-b border-border py-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <TrendingUp className="size-4 text-primary" aria-hidden />
              Trending tags
            </CardTitle>
            <CardDescription className="text-sm">
              Tags with the most engagement right now.
            </CardDescription>
          </CardHeader>
          <CardContent className="py-4">
            <ol className="flex flex-wrap gap-2">
              {trending.map((tag, index) => (
                <li
                  key={tag.id}
                  className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  <span
                    className={
                      "grid size-5 place-items-center rounded text-[11px] font-semibold tabular-nums " +
                      (index === 0 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")
                    }
                    aria-hidden
                  >
                    {index + 1}
                  </span>
                  <span className="font-medium text-foreground">{tag.name}</span>
                  <span className="flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                    <Eye className="size-3" aria-hidden />
                    <span className="sr-only">Views:</span>
                    {tag.total_views.toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
                    <Heart className="size-3" aria-hidden />
                    <span className="sr-only">Likes:</span>
                    {tag.total_likes.toLocaleString()}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Tags table */}
      <Card className="gap-0 rounded-xl py-0">
        <CardHeader className="border-b border-border py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                aria-label="Search tags"
                placeholder="Search tags…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 pl-9"
              />
            </div>
            {search && (
              <Button
                variant="ghost"
                onClick={() => setSearch("")}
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
            <Table className="min-w-[520px]">
              <TableCaption className="sr-only">
                {isLoading
                  ? "Loading tags"
                  : `${filteredTags.length} tag${filteredTags.length === 1 ? "" : "s"} found`}
              </TableCaption>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="w-12 pl-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">#</TableHead>
                  <TableHead className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Name</TableHead>
                  <TableHead className="text-right text-xs font-medium uppercase tracking-wide text-muted-foreground">Posts</TableHead>
                  <TableHead className="hidden text-right text-xs font-medium uppercase tracking-wide text-muted-foreground sm:table-cell">Views</TableHead>
                  <TableHead className="hidden text-right text-xs font-medium uppercase tracking-wide text-muted-foreground sm:table-cell">Likes</TableHead>
                  <TableHead className="hidden text-xs font-medium uppercase tracking-wide text-muted-foreground md:table-cell">Last used</TableHead>
                  <TableHead className="w-14 pr-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody aria-busy={isLoading}>
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i} className="h-[57px]">
                      <TableCell className="pl-4"><Skeleton className="h-4 w-5" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-[140px] rounded-full" /></TableCell>
                      <TableCell><Skeleton className="ml-auto h-4 w-8" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="ml-auto h-4 w-10" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="ml-auto h-4 w-8" /></TableCell>
                      <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell className="pr-4"><Skeleton className="ml-auto size-9 rounded-md" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredTags.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={7} className="py-4">
                      {tags.length === 0 ? (
                        <EmptyState
                          icon={TagIcon}
                          title="No tags yet"
                          description="Create the first tag so authors can categorize their posts."
                          actions={[{ label: "New tag", onClick: () => setModalOpen(true) }]}
                        />
                      ) : (
                        <EmptyState
                          icon={SearchX}
                          title="No tags match your search"
                          description={`Nothing found for "${search}".`}
                          actions={[{ label: "Clear search", variant: "outline", onClick: () => setSearch("") }]}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTags.map((tag, index) => {
                    const usage = tag.id !== undefined ? tagStats?.get(tag.id) : undefined;
                    // Absent from a complete (under 100 rows) stats list means no published posts;
                    // otherwise the tag may just fall outside the API's top 100.
                    const fallback = tagStats && tagStats.size < 100 ? "0" : "—";
                    return (
                    <TableRow key={tag.id ?? tag.name}>
                      <TableCell className="pl-4 text-xs tabular-nums text-muted-foreground">
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-medium">
                          {tag.name}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {usage ? usage.postCount.toLocaleString() : fallback}
                      </TableCell>
                      <TableCell className="hidden text-right tabular-nums text-muted-foreground sm:table-cell">
                        {usage ? usage.totalViews.toLocaleString() : fallback}
                      </TableCell>
                      <TableCell className="hidden text-right tabular-nums text-muted-foreground sm:table-cell">
                        {usage ? usage.totalLikes.toLocaleString() : fallback}
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground md:table-cell">
                        {usage?.lastUsedAt ? (
                          <time dateTime={usage.lastUsedAt} title={new Date(usage.lastUsedAt).toLocaleString()}>
                            {formatDistanceToNow(new Date(usage.lastUsedAt), { addSuffix: true })}
                          </time>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        {tag.id !== undefined && (
                          <TagActionComponent tag={tag} refetchTags={fetchTags} />
                        )}
                      </TableCell>
                    </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
