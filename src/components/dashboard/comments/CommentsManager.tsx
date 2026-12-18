"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { MessageSquare, MessageSquareOff, RotateCcw, Search, SearchX, X } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { EmptyState } from "@/components/common/EmptyState";
import { Paginate } from "@/components/common/Paginate";
import { authStore } from "@/stores/userStore";
import { commentReportsStore } from "@/stores/comment-reports-store";
import {
  pageSearchFromIndex,
  searchHref,
  validateDashboardCommentsSearch,
} from "@/lib/blog-feed-data";
import {
  type CommentCounts,
  type CommentFilter,
  type CommentModerationStatus,
  type CommentPostSummary,
  type ManagedComment,
  deleteManagedComment,
  resolveCommentReports,
  fetchCommentCounts,
  forEachComment,
  listAllMatchingComments,
  listManagedComments,
  listMyPostsForPicker,
  setCommentStatus,
} from "@/lib/comments-api";
import {
  CommentAuthorLine,
  CommentDate,
  CommentRowMenu,
  CommentStatusBadge,
  DeleteCommentsDialog,
  ReportSummaryLine,
  type RowAction,
} from "./parts";

const PAGE_SIZE = 20;
const UNDO_MS = 6000;

const FILTER_TABS: { value: CommentFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "hidden", label: "Hidden" },
  { value: "reported", label: "Reported" },
  { value: "spam", label: "Spam" },
];

type ListState =
  | { key: string; status: "ready"; items: ManagedComment[]; total: number }
  | { key: string; status: "error" };

type Selection = {
  key: string;
  /** Selected rows by id (current page). */
  rows: Map<string, ManagedComment>;
  /** "Select all n": every comment matching the current filters. */
  allMatching: boolean;
};

type DeleteTarget = { comments: ManagedComment[]; allMatching: boolean; count: number };

function plural(n: number, one: string, many = `${one}s`) {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

function statusToast(status: CommentModerationStatus, n: number) {
  if (status === "hidden") {
    return n === 1
      ? "Comment hidden. Only you and the commenter can see it."
      : `${plural(n, "comment")} hidden. Only you and the commenters can see them.`;
  }
  if (status === "spam") {
    return n === 1
      ? "Comment marked as spam. Readers can't see it."
      : `${plural(n, "comment")} marked as spam. Readers can't see them.`;
  }
  return n === 1 ? "Comment is visible to readers again." : `${plural(n, "comment")} are visible again.`;
}

export function CommentsManager() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSearch = validateDashboardCommentsSearch(Object.fromEntries(searchParams));
  const pageIndex = Math.max(0, (urlSearch.page ?? 1) - 1);
  const urlQ = urlSearch.q ?? "";
  const filter: CommentFilter = urlSearch.status ?? "all";
  const postSlug = urlSearch.post;
  const ownerUsername = authStore((state) => state.data.username) ?? "";
  const refreshPendingReports = commentReportsStore((state) => state.refresh);

  // ---- URL helpers -------------------------------------------------------
  const updateSearch = useCallback(
    (patch: { q?: string; status?: CommentFilter; post?: string | null; page?: number }) => {
      const q = "q" in patch ? patch.q?.trim() || undefined : urlSearch.q;
      const status = "status" in patch ? patch.status : urlSearch.status;
      const post = "post" in patch ? patch.post || undefined : urlSearch.post;
      router.replace(
        searchHref(pathname, {
          page: pageSearchFromIndex(patch.page ?? 0),
          q,
          status: status && status !== "all" ? status : undefined,
          post,
        }),
        { scroll: false },
      );
    },
    [router, pathname, urlSearch.q, urlSearch.status, urlSearch.post],
  );

  // ---- Search input (debounced into the URL) -----------------------------
  const [searchInput, setSearchInput] = useState(urlQ);
  const [syncedQ, setSyncedQ] = useState(urlQ);
  if (syncedQ !== urlQ) {
    // The URL changed elsewhere (back button, "Clear search").
    setSyncedQ(urlQ);
    setSearchInput(urlQ);
  }
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(searchTimer.current), []);
  function onSearchChange(value: string) {
    setSearchInput(value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => updateSearch({ q: value }), 300);
  }
  function clearSearch() {
    clearTimeout(searchTimer.current);
    setSearchInput("");
    updateSearch({ q: "" });
  }

  // ---- Posts for the picker / slug → id ----------------------------------
  const [posts, setPosts] = useState<CommentPostSummary[] | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    listMyPostsForPicker(undefined, controller.signal)
      .then(setPosts)
      .catch(() => {
        if (!controller.signal.aborted) setPosts([]);
      });
    return () => controller.abort();
  }, []);
  const selectedPost = postSlug ? posts?.find((p) => p.slug === postSlug) : undefined;
  const postPending = Boolean(postSlug) && posts === null;
  const postMissing = Boolean(postSlug) && posts !== null && !selectedPost;
  const postId = selectedPost?.id;

  // ---- List --------------------------------------------------------------
  const [reloadKey, setReloadKey] = useState(0);
  const listKey = JSON.stringify([pageIndex, urlQ, filter, postId ?? null, reloadKey]);
  const selectionScope = JSON.stringify([urlQ, filter, postId ?? null, pageIndex]);
  const [list, setList] = useState<ListState | null>(null);

  useEffect(() => {
    if (postPending || postMissing) return;
    const controller = new AbortController();
    listManagedComments(
      { offset: pageIndex * PAGE_SIZE, limit: PAGE_SIZE, filter, postId, search: urlQ },
      controller.signal,
    )
      .then(({ items, total }) => setList({ key: listKey, status: "ready", items, total }))
      .catch(() => {
        if (!controller.signal.aborted) setList({ key: listKey, status: "error" });
      });
    return () => controller.abort();
  }, [listKey, pageIndex, urlQ, filter, postId, postPending, postMissing]);

  const loading = !postMissing && (postPending || list?.key !== listKey);
  // Keep showing the previous rows while a reload after an action is in flight.
  const shown = list?.status === "ready" ? list : null;
  const items = useMemo(() => shown?.items ?? [], [shown]);
  const total = shown?.total ?? 0;

  // ---- Counts ------------------------------------------------------------
  const [countsKey, setCountsKey] = useState(0);
  const [counts, setCounts] = useState<CommentCounts | null>(null);
  useEffect(() => {
    if (postPending || postMissing) return;
    const controller = new AbortController();
    fetchCommentCounts({ postId, search: urlQ }, controller.signal)
      .then(setCounts)
      .catch(() => {
        if (!controller.signal.aborted) setCounts(null);
      });
    return () => controller.abort();
  }, [postId, urlQ, countsKey, postPending, postMissing]);

  const afterChange = useCallback(() => {
    setCountsKey((k) => k + 1);
    void refreshPendingReports();
  }, [refreshPendingReports]);

  // ---- Selection ---------------------------------------------------------
  const [selection, setSelection] = useState<Selection>({
    key: selectionScope,
    rows: new Map(),
    allMatching: false,
  });
  const sel: Selection =
    selection.key === selectionScope ? selection : { key: selectionScope, rows: new Map(), allMatching: false };
  const selectedCount = sel.allMatching ? total : sel.rows.size;
  const pageAllSelected = items.length > 0 && items.every((c) => sel.rows.has(c.id));
  const pageSomeSelected = items.some((c) => sel.rows.has(c.id));
  const [selectMode, setSelectMode] = useState(false);

  function clearSelection() {
    setSelection({ key: selectionScope, rows: new Map(), allMatching: false });
  }
  function toggleRow(comment: ManagedComment, checked: boolean) {
    const rows = new Map(sel.rows);
    if (checked) rows.set(comment.id, comment);
    else rows.delete(comment.id);
    setSelection({ key: selectionScope, rows, allMatching: false });
  }
  function togglePage(checked: boolean) {
    const rows = new Map(sel.rows);
    for (const c of items) {
      if (checked) rows.set(c.id, c);
      else rows.delete(c.id);
    }
    setSelection({ key: selectionScope, rows, allMatching: false });
  }
  function selectAllMatching() {
    const rows = new Map(items.map((c) => [c.id, c] as const));
    setSelection({ key: selectionScope, rows, allMatching: true });
  }

  // ---- Actions -----------------------------------------------------------
  const patchItems = useCallback(
    (update: (c: ManagedComment) => ManagedComment) => {
      setList((current) =>
        current?.status === "ready" ? { ...current, items: current.items.map(update) } : current,
      );
    },
    [],
  );

  async function resolveTargets(comments: ManagedComment[], allMatching: boolean) {
    if (!allMatching) return comments;
    return listAllMatchingComments({ filter, postId, search: urlQ });
  }

  async function applyStatus(
    targets: ManagedComment[],
    status: CommentModerationStatus,
    undoable: boolean,
  ): Promise<void> {
    if (targets.length === 0) return;
    const previous = new Map(targets.map((c) => [c.id, c.status] as const));
    const previousReports = new Map(targets.map((c) => [c.id, c.reports] as const));
    // Hiding or marking spam also marks the pending reports reviewed (backend).
    const closesReports = status !== "visible";
    patchItems((c) =>
      previous.has(c.id) ? { ...c, status, reports: closesReports ? null : c.reports } : c,
    );

    const failed = await forEachComment(targets, (c) => setCommentStatus(c, status));
    if (failed.length > 0) {
      const failedIds = new Set(failed.map((c) => c.id));
      patchItems((c) =>
        failedIds.has(c.id)
          ? { ...c, status: previous.get(c.id) ?? c.status, reports: previousReports.get(c.id) ?? c.reports }
          : c,
      );
    }
    afterChange();

    const done = targets.filter((c) => !failed.some((f) => f.id === c.id));
    if (done.length === 0) {
      toast.error(
        targets.length === 1 ? "Couldn't update the comment" : "Couldn't update the comments",
      );
      return;
    }
    if (failed.length > 0) {
      toast.error(`${plural(failed.length, "comment")} couldn't be updated`);
    }
    if (!undoable) {
      toast.success(done.length === 1 ? "Change undone" : `Undone for ${plural(done.length, "comment")}`);
      return;
    }
    const reviewed = closesReports && done.some((c) => previousReports.get(c.id));
    toast.success(statusToast(status, done.length), {
      // Undo restores the status only; reviewed reports stay closed.
      description: reviewed
        ? done.length === 1
          ? "Its pending reports were marked as reviewed."
          : "Their pending reports were marked as reviewed."
        : undefined,
      duration: UNDO_MS,
      action: {
        label: "Undo",
        onClick: () => {
          // Restore each comment to its own previous status.
          const groups = new Map<CommentModerationStatus, ManagedComment[]>();
          for (const c of done) {
            const prev = previous.get(c.id) ?? "visible";
            groups.set(prev, [...(groups.get(prev) ?? []), c]);
          }
          for (const [prev, group] of groups) void applyStatus(group, prev, false);
        },
      },
    });
  }

  async function runStatus(comments: ManagedComment[], allMatching: boolean, status: CommentModerationStatus) {
    let targets: ManagedComment[];
    try {
      targets = await resolveTargets(comments, allMatching);
    } catch {
      toast.error("Couldn't load the selected comments");
      return;
    }
    // Skip comments already in that state (unless they still have pending reports to close).
    targets = targets.filter((c) => c.status !== status || (status !== "visible" && c.reports));
    clearSelection();
    if (targets.length === 0) {
      toast.info(status === "hidden" ? "Already hidden" : status === "spam" ? "Already marked as spam" : "Already visible");
      return;
    }
    await applyStatus(targets, status, true);
    if (allMatching) setReloadKey((k) => k + 1);
  }

  async function dismiss(comment: ManagedComment) {
    try {
      await resolveCommentReports(comment, "dismissed");
      patchItems((c) => (c.id === comment.id ? { ...c, reports: null } : c));
      afterChange();
      toast.success("Reports dismissed");
    } catch {
      toast.error("Couldn't dismiss the reports");
    }
  }

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const targets = await resolveTargets(deleteTarget.comments, deleteTarget.allMatching);
      const failed = await forEachComment(targets, deleteManagedComment);
      const deleted = targets.length - failed.length;
      if (deleted > 0) toast.success(`${deleted === 1 ? "Comment" : plural(deleted, "comment")} deleted`);
      if (failed.length > 0) toast.error(`${plural(failed.length, "comment")} couldn't be deleted`);
    } catch {
      toast.error("Couldn't delete the comments");
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
      clearSelection();
      setReloadKey((k) => k + 1);
      afterChange();
    }
  }

  function onRowAction(comment: ManagedComment, action: RowAction) {
    if (action.type === "status") void runStatus([comment], false, action.status);
    else if (action.type === "dismiss") void dismiss(comment);
    else setDeleteTarget({ comments: [comment], allMatching: false, count: 1 });
  }

  function bulk(action: "hide" | "spam" | "delete") {
    const comments = [...sel.rows.values()];
    if (action === "delete") {
      setDeleteTarget({ comments, allMatching: sel.allMatching, count: selectedCount });
    } else {
      void runStatus(comments, sel.allMatching, action === "hide" ? "hidden" : "spam");
    }
  }

  // ---- Pagination --------------------------------------------------------
  const getPageHref = useCallback(
    (index: number) => {
      const params = new URLSearchParams();
      if (index > 0) params.set("page", String(index + 1));
      if (urlQ) params.set("q", urlQ);
      if (filter !== "all") params.set("status", filter);
      if (postSlug) params.set("post", postSlug);
      const qs = params.toString();
      return qs ? `?${qs}` : "";
    },
    [urlQ, filter, postSlug],
  );
  const goToPage = (index: number) => updateSearch({ page: index, q: urlQ });

  // ---- Render helpers ----------------------------------------------------
  const showCheckboxes = selectMode || selectedCount > 0;
  const filterNoun =
    filter === "all" ? "comment" : filter === "spam" ? "spam comment" : `${filter} comment`;
  const isError = list?.key === listKey && list.status === "error";

  function emptyState() {
    if (postMissing) {
      return (
        <EmptyState
          icon={SearchX}
          title="Post not found"
          description={`None of your posts has the address “${postSlug}”. It may have been renamed or deleted.`}
          actions={[{ label: "View all comments", variant: "outline", onClick: () => updateSearch({ post: null }) }]}
        />
      );
    }
    if (isError) {
      return (
        <div role="alert">
          <EmptyState
            icon={RotateCcw}
            title="Couldn't load comments"
            description="Something went wrong while fetching comments. Check your connection and try again."
            actions={[{ label: "Retry", onClick: () => setReloadKey((k) => k + 1) }]}
          />
        </div>
      );
    }
    if (urlQ) {
      return (
        <EmptyState
          icon={SearchX}
          title={`No comments match “${urlQ}”`}
          description="Try a different word, or clear the search to see every comment."
          actions={[{ label: "Clear search", variant: "outline", onClick: clearSearch }]}
        />
      );
    }
    const viewAll = [{ label: "View all comments", variant: "outline" as const, onClick: () => updateSearch({ status: "all" }) }];
    if (filter === "hidden") {
      return (
        <EmptyState
          icon={MessageSquare}
          title="No hidden comments"
          description="Comments you hide show up here. Readers can't see them on your posts, and you can unhide them at any time."
          actions={viewAll}
        />
      );
    }
    if (filter === "reported") {
      return (
        <EmptyState
          icon={MessageSquare}
          title="No reported comments"
          description="When readers report a comment on your posts, it shows up here for you to review."
          actions={viewAll}
        />
      );
    }
    if (filter === "spam") {
      return (
        <EmptyState
          icon={MessageSquare}
          title="No spam"
          description="Comments you mark as spam show up here. Readers can't see them, and you can restore them at any time."
          actions={viewAll}
        />
      );
    }
    return (
      <EmptyState
        icon={MessageSquareOff}
        title={postSlug ? "No comments on this post yet" : "No comments yet"}
        description="When readers comment on your posts, you can review and moderate them here."
      />
    );
  }

  function reportedActions(comment: ManagedComment) {
    if (filter !== "reported" || !comment.reports?.count) return null;
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" className="cursor-pointer" onClick={() => void dismiss(comment)}>
          Dismiss reports
        </Button>
        <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => onRowAction(comment, { type: "status", status: "hidden" })}>
          Hide
        </Button>
        <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => onRowAction(comment, { type: "status", status: "spam" })}>
          Mark as spam
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="cursor-pointer border-destructive text-destructive hover:bg-destructive-subtle hover:text-destructive"
          onClick={() => onRowAction(comment, { type: "delete" })}
        >
          Delete
        </Button>
      </div>
    );
  }

  const rows = loading && !shown ? null : items;

  return (
    <div className={cn("mx-auto flex w-full max-w-7xl flex-col gap-6", selectedCount > 0 && "max-md:pb-28")}>
      <header className="min-w-0 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Comments</h1>
        <p className="text-sm text-muted-foreground">
          Review and moderate comments on your posts. Hidden comments are visible only to you and the commenter.
        </p>
      </header>

      <Card className="gap-0 overflow-visible rounded-xl py-0">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-border p-4 md:p-5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 lg:flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              type="search"
              aria-label="Search comments"
              placeholder="Search comments…"
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-10 pl-9"
            />
          </div>

          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
            {postSlug ? (
              <div className="flex h-10 min-w-0 items-center gap-2 rounded-md border border-primary bg-primary-subtle pl-3 pr-1 text-sm sm:w-[260px]">
                <span className="shrink-0 text-muted-foreground">Post</span>
                <span className="min-w-0 flex-1 truncate font-medium text-foreground" title={selectedPost?.title ?? postSlug}>
                  {selectedPost?.title ?? postSlug}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
                  aria-label="Show comments on all posts"
                  onClick={() => updateSearch({ post: null })}
                >
                  <X className="size-4" aria-hidden />
                </Button>
              </div>
            ) : (
              <Combobox
                items={posts ?? []}
                value={null}
                onValueChange={(post: CommentPostSummary | null) => {
                  if (post) updateSearch({ post: post.slug });
                }}
                itemToStringLabel={(post: CommentPostSummary) => post.title}
                isItemEqualToValue={(a: CommentPostSummary, b: CommentPostSummary) => a.id === b.id}
              >
                <ComboboxInput
                  aria-label="Filter by post"
                  placeholder={posts === null ? "Loading posts…" : "All posts"}
                  disabled={posts === null}
                  className="h-10 w-full sm:w-[260px]"
                />
                <ComboboxContent>
                  <ComboboxEmpty>No posts match.</ComboboxEmpty>
                  <ComboboxList>
                    {(post: CommentPostSummary) => (
                      <ComboboxItem key={post.id} value={post}>
                        <span className="truncate">{post.title}</span>
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            )}

            <div className="flex min-w-0 items-center gap-2">
              <div className="-mx-1 min-w-0 flex-1 overflow-x-auto px-1 [scrollbar-width:none]">
                <Tabs value={filter} onValueChange={(value) => updateSearch({ status: value as CommentFilter, q: urlQ })}>
                  <TabsList aria-label="Filter by status" className="h-10">
                    {FILTER_TABS.map((tab) => (
                      <TabsTrigger key={tab.value} value={tab.value} className="cursor-pointer gap-1.5 px-3">
                        {tab.label}
                        {counts && (
                          <span className="tabular-nums text-muted-foreground">
                            {counts[tab.value].toLocaleString()}
                          </span>
                        )}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>
              <Button
                variant="outline"
                className={cn("h-10 shrink-0 cursor-pointer md:hidden", items.length === 0 && "hidden")}
                aria-pressed={selectMode}
                onClick={() => {
                  if (selectMode) clearSelection();
                  setSelectMode((on) => !on);
                }}
              >
                {selectMode ? "Done" : "Select"}
              </Button>
            </div>
          </div>
        </div>

        {/* Bulk bar */}
        {selectedCount > 0 && (
          <div
            role="region"
            aria-label="Bulk actions"
            className={cn(
              "flex items-center gap-3 border-b border-border bg-primary-subtle px-4 py-2.5 md:px-5",
              "max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:flex-wrap max-md:border-t max-md:border-b-0 max-md:bg-card max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:shadow-[0_-4px_16px_rgb(0_0_0/0.08)]",
            )}
          >
            <Checkbox
              className="hidden md:flex"
              checked={pageAllSelected}
              indeterminate={!pageAllSelected && pageSomeSelected}
              onCheckedChange={(checked) => (checked ? togglePage(true) : clearSelection())}
              aria-label="Select comments on this page"
            />
            <p className="text-sm font-semibold text-foreground" aria-live="polite">
              {selectedCount.toLocaleString()} selected
            </p>
            {!sel.allMatching && pageAllSelected && total > items.length && (
              <Button variant="link" size="sm" className="h-auto cursor-pointer px-0" onClick={selectAllMatching}>
                Select all {total.toLocaleString()}
              </Button>
            )}
            <div className="ml-auto flex items-center gap-2 max-md:w-full max-md:order-last">
              <Button variant="outline" className="h-9 cursor-pointer max-md:flex-1" onClick={() => bulk("hide")}>
                Hide
              </Button>
              <Button variant="outline" className="h-9 cursor-pointer max-md:flex-1" onClick={() => bulk("spam")}>
                Mark as spam
              </Button>
              <Button
                variant="outline"
                className="h-9 cursor-pointer border-destructive text-destructive hover:bg-destructive-subtle hover:text-destructive max-md:flex-1"
                onClick={() => bulk("delete")}
              >
                Delete
              </Button>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              className="cursor-pointer text-muted-foreground hover:text-foreground max-md:ml-auto"
              aria-label="Clear selection"
              onClick={clearSelection}
            >
              <X className="size-4" aria-hidden />
            </Button>
          </div>
        )}

        <TooltipProvider>
          {/* Desktop table */}
          <div className="hidden md:block" aria-busy={loading}>
            <table className="w-full caption-bottom text-sm">
              <caption className="sr-only">
                Comments on your posts{postSlug ? ` (${selectedPost?.title ?? postSlug})` : ""}, page {pageIndex + 1}.
              </caption>
              <thead>
                <tr className="border-b border-border bg-muted/60 text-left">
                  <th scope="col" className="w-14 py-3 pl-5">
                    <Checkbox
                      checked={pageAllSelected}
                      indeterminate={!pageAllSelected && pageSomeSelected}
                      disabled={items.length === 0}
                      onCheckedChange={(checked) => togglePage(Boolean(checked))}
                      aria-label="Select comments on this page"
                    />
                  </th>
                  <th scope="col" className="py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Comment
                  </th>
                  <th scope="col" className="w-36 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Status
                  </th>
                  <th scope="col" className="w-32 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Date
                  </th>
                  <th scope="col" className="w-16 py-3 pr-5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows === null ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="border-b border-border last:border-b-0">
                      <td className="py-4 pl-5 align-top"><Skeleton className="size-4" /></td>
                      <td className="py-4 pr-6">
                        <Skeleton className="mb-3 h-5 w-64" />
                        <Skeleton className="h-4 w-full max-w-xl" />
                      </td>
                      <td className="py-4 align-top"><Skeleton className="h-5 w-16 rounded-full" /></td>
                      <td className="py-4 align-top"><Skeleton className="h-4 w-14" /></td>
                      <td className="py-4 pr-5" />
                    </tr>
                  ))
                ) : rows.length === 0 || isError || postMissing ? (
                  <tr>
                    <td colSpan={5} className="py-8">{emptyState()}</td>
                  </tr>
                ) : (
                  rows.map((comment) => {
                    const checked = sel.rows.has(comment.id) || sel.allMatching;
                    return (
                      <tr
                        key={comment.id}
                        className={cn(
                          "border-b border-border align-top transition-colors last:border-b-0",
                          checked ? "bg-primary-subtle" : "hover:bg-muted/40",
                        )}
                      >
                        <td className="py-4 pl-5">
                          <Checkbox
                            className="mt-1.5"
                            checked={checked}
                            onCheckedChange={(value) => toggleRow(comment, Boolean(value))}
                            aria-label={`Select comment by ${comment.user?.username ?? "deleted user"}`}
                          />
                        </td>
                        <td className="py-4 pr-6">
                          <div className="flex min-w-0 flex-col gap-2.5">
                            <CommentAuthorLine comment={comment} ownerUsername={ownerUsername} />
                            <p className="line-clamp-2 break-words text-sm leading-relaxed text-foreground" title={comment.text}>
                              {comment.text}
                            </p>
                            {comment.reports?.count ? (
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <ReportSummaryLine comment={comment} detailed={filter === "reported"} />
                                {reportedActions(comment)}
                              </div>
                            ) : null}
                          </div>
                        </td>
                        <td className="py-4">
                          <div className="pt-1"><CommentStatusBadge comment={comment} /></div>
                        </td>
                        <td className="whitespace-nowrap py-4 text-sm text-muted-foreground">
                          <div className="pt-1"><CommentDate iso={comment.created_at} /></div>
                        </td>
                        <td className="py-3 pr-5 text-right">
                          <CommentRowMenu
                            comment={comment}
                            ownerUsername={ownerUsername}
                            onAction={(action) => onRowAction(comment, action)}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden" aria-busy={loading}>
            {rows === null ? (
              <ul className="divide-y divide-border">
                {Array.from({ length: 4 }).map((_, i) => (
                  <li key={i} className="space-y-3 p-4">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-32" />
                  </li>
                ))}
              </ul>
            ) : rows.length === 0 || isError || postMissing ? (
              <div className="px-4 py-4">{emptyState()}</div>
            ) : (
              <ul className="divide-y divide-border">
                {rows.map((comment) => {
                  const checked = sel.rows.has(comment.id) || sel.allMatching;
                  return (
                    <li
                      key={comment.id}
                      className={cn("flex gap-3 p-4 transition-colors", checked && "bg-primary-subtle")}
                    >
                      {showCheckboxes && (
                        <Checkbox
                          className="mt-1.5"
                          checked={checked}
                          onCheckedChange={(value) => toggleRow(comment, Boolean(value))}
                          aria-label={`Select comment by ${comment.user?.username ?? "deleted user"}`}
                        />
                      )}
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <div className="flex items-start gap-2">
                          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                            <CommentAuthorLine comment={{ ...comment, post: null }} ownerUsername={ownerUsername} />
                            <CommentStatusBadge comment={comment} />
                          </div>
                          <div className="-mr-2 -mt-2 shrink-0">
                            <CommentRowMenu
                              comment={comment}
                              ownerUsername={ownerUsername}
                              onAction={(action) => onRowAction(comment, action)}
                            />
                          </div>
                        </div>
                        <p className="line-clamp-3 break-words text-sm leading-relaxed text-foreground">{comment.text}</p>
                        <ReportSummaryLine comment={comment} detailed={filter === "reported"} />
                        {reportedActions(comment)}
                        <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                          {comment.post && (
                            <span className="min-w-0 truncate">
                              on <span className="font-medium text-primary">{comment.post.title}</span>
                            </span>
                          )}
                          <span aria-hidden>·</span>
                          <CommentDate iso={comment.created_at} className="shrink-0" />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </TooltipProvider>

        {/* Footer */}
        {total > 0 && !postMissing && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row md:px-5">
            <p className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
              {total === 1 ? (
                `Showing 1 of 1 ${filterNoun}`
              ) : (
                <>
                  Showing {(pageIndex * PAGE_SIZE + 1).toLocaleString()}–
                  {Math.min((pageIndex + 1) * PAGE_SIZE, total).toLocaleString()} of {total.toLocaleString()}{" "}
                  {filterNoun}s
                </>
              )}
            </p>
            {total > PAGE_SIZE && (
              <Paginate
                prev={() => goToPage(pageIndex - 1)}
                next={() => goToPage(pageIndex + 1)}
                goToPage={goToPage}
                limit={PAGE_SIZE}
                offset={pageIndex * PAGE_SIZE}
                total={total}
                length={items.length}
                currentPage={pageIndex}
                getPageHref={getPageHref}
              />
            )}
          </div>
        )}
      </Card>

      <DeleteCommentsDialog
        count={deleteTarget?.count ?? 1}
        open={deleteTarget !== null}
        deleting={deleting}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
