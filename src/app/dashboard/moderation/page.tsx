"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useCallback, useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { CircleCheck, Clock, ExternalLink, EyeOff, Flag, Loader2, ShieldCheck } from "lucide-react";
import { Paginate } from "@/components/common/Paginate";
import { StatCard } from "@/components/dashboard/StatCard";
import { EmptyState } from "@/components/common/EmptyState";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { getToken, RemoveToken } from "@/utils/Auth";
import { apiClient, isHttpError } from "@/utils/fetch";
import {
  reportReasonLabel,
  type PostModerationAction,
  type PostModerationActionType,
  type PostReport,
  type PostReportGroup,
  type PostReportReason,
  type PostReportStatus,
} from "@/types/post-report";

const LIMIT = 20;

const ACTION_LABEL: Record<PostModerationActionType, string> = {
  hide: "Hid the post",
  unhide: "Made the post visible again",
  dismiss: "Dismissed the reports",
};

const SUCCESS_MESSAGE: Record<PostModerationActionType, string> = {
  hide: "Post hidden and reports resolved",
  unhide: "Post is visible again",
  dismiss: "Reports dismissed",
};

/** `GET /api/posts/reports/stats`. */
interface ReportStats {
  pending: number;
  resolved: number;
  dismissed: number;
  hidden_posts: number;
  avg_response_hours: number | null;
}

function formatHours(hours: number | null): string {
  if (hours === null) return "—";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < 48) return `${hours.toFixed(1)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

// Badge tone by severity: abuse is red, low-quality content amber, the rest neutral.
const REASON_TONE: Partial<Record<PostReportReason, string>> = {
  harassment: "border-destructive/30 bg-destructive/10 text-destructive",
  hate: "border-destructive/30 bg-destructive/10 text-destructive",
  nsfw: "border-destructive/30 bg-destructive/10 text-destructive",
  spam: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  misinformation: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
};

interface Paged<T> {
  success: boolean;
  data: T[];
  meta?: { total_items: number };
}

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}` };
}

function errorMessage(error: unknown, fallback: string): string {
  if (isHttpError(error)) {
    const msg = (error.response?.data as { message?: string } | undefined)?.message;
    if (msg) return msg;
  }
  return fallback;
}

export default function ModerationPage() {
  const router = useRouter();
  const [status, setStatus] = useState<PostReportStatus>("pending");
  const [offset, setOffset] = useState(0);
  const [groups, setGroups] = useState<PostReportGroup[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  // undefined while loading, null when the request failed.
  const [stats, setStats] = useState<ReportStats | null | undefined>(undefined);

  const [selected, setSelected] = useState<PostReportGroup | null>(null);
  const [reports, setReports] = useState<PostReport[]>([]);
  const [history, setHistory] = useState<PostModerationAction[]>([]);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailKey, setDetailKey] = useState(0);
  const [note, setNote] = useState("");
  const [busyAction, setBusyAction] = useState<PostModerationActionType | null>(null);

  const handleAuthError = useCallback(
    (error: unknown): boolean => {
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
    },
    [router],
  );

  useEffect(() => {
    let ignore = false;
    async function load() {
      setIsLoading(true);
      try {
        const { data } = await apiClient.get<Paged<PostReportGroup>>("/api/posts/reports", {
          params: { status, limit: LIMIT, offset },
          headers: authHeaders(),
        });
        if (ignore) return;
        setGroups(data?.data ?? []);
        setTotal(data?.meta?.total_items ?? 0);
      } catch (error) {
        if (ignore || handleAuthError(error)) return;
        toast.error(errorMessage(error, "Failed to load reported posts"));
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [status, offset, reloadKey, handleAuthError]);

  // KPI row; reloaded with the list after every moderation action.
  useEffect(() => {
    let ignore = false;
    async function loadStats() {
      try {
        const { data } = await apiClient.get<{ data?: ReportStats }>("/api/posts/reports/stats", {
          headers: authHeaders(),
        });
        if (!ignore) setStats(data?.data ?? null);
      } catch (error) {
        // The list request reports errors; the KPI row falls back to "—".
        if (!ignore && !handleAuthError(error)) setStats(null);
      }
    }
    loadStats();
    return () => {
      ignore = true;
    };
  }, [reloadKey, handleAuthError]);

  const selectedPostId = selected?.post_id;
  useEffect(() => {
    if (!selectedPostId) return;
    let ignore = false;
    async function loadDetail(postId: string) {
      setIsLoadingDetail(true);
      try {
        const headers = authHeaders();
        const [reportsRes, historyRes] = await Promise.all([
          apiClient.get<Paged<PostReport>>(`/api/posts/${postId}/reports`, {
            params: { status, limit: 100 },
            headers,
          }),
          apiClient.get<Paged<PostModerationAction>>(`/api/posts/${postId}/moderation`, {
            params: { limit: 20 },
            headers,
          }),
        ]);
        if (ignore) return;
        setReports(reportsRes.data?.data ?? []);
        setHistory(historyRes.data?.data ?? []);
      } catch (error) {
        if (ignore || handleAuthError(error)) return;
        toast.error(errorMessage(error, "Failed to load details"));
      } finally {
        if (!ignore) setIsLoadingDetail(false);
      }
    }
    loadDetail(selectedPostId);
    return () => {
      ignore = true;
    };
  }, [selectedPostId, status, detailKey, handleAuthError]);

  function resetReview() {
    setSelected(null);
    setReports([]);
    setHistory([]);
    setNote("");
  }

  function closeReview() {
    if (busyAction) return;
    resetReview();
  }

  async function moderate(action: PostModerationActionType) {
    if (!selected) return;
    setBusyAction(action);
    try {
      await apiClient.post(
        `/api/posts/${selected.post_id}/moderation`,
        { action, note: note.trim() || null },
        { headers: authHeaders() },
      );
      toast.success(SUCCESS_MESSAGE[action]);
      setNote("");
      if (action === "unhide") {
        // The dialog stays open on the same post: show the new state and history.
        setSelected((prev) => (prev ? { ...prev, hidden_at: null } : prev));
        setGroups((prev) => prev.map((g) => (g.post_id === selected.post_id ? { ...g, hidden_at: null } : g)));
        setDetailKey((k) => k + 1);
      } else {
        // The post leaves the pending queue, so close the dialog and reload the list.
        // resetReview skips the busy guard: closeReview would see the stale busyAction and bail.
        resetReview();
        setReloadKey((k) => k + 1);
      }
    } catch (error) {
      if (!handleAuthError(error)) toast.error(errorMessage(error, "Failed to apply the action"));
    } finally {
      setBusyAction(null);
    }
  }

  const page = Math.floor(offset / LIMIT) + 1;
  const spinner = <Loader2 className="size-4 animate-spin" aria-hidden />;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="min-w-0 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Moderation</h1>
        <p className="text-sm text-muted-foreground">
          Posts reported by readers. Hiding a post removes it from public pages without deleting it.
        </p>
      </header>

      <section aria-labelledby="moderation-kpi-heading">
        <h2 id="moderation-kpi-heading" className="sr-only">
          Report totals
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <StatCard
            title="Pending reports"
            value={stats ? stats.pending.toLocaleString() : "—"}
            helper={stats?.pending === 1 ? "Post waiting for review" : "Posts waiting for review"}
            icon={Flag}
            iconClassName="bg-destructive/10 text-destructive"
            isLoading={stats === undefined}
          />
          <StatCard
            title="Resolved"
            value={stats ? stats.resolved.toLocaleString() : "—"}
            helper={stats ? `${stats.dismissed.toLocaleString()} dismissed` : "Reviewed posts"}
            icon={CircleCheck}
            iconClassName="bg-primary/10 text-primary"
            isLoading={stats === undefined}
          />
          <StatCard
            title="Hidden posts"
            value={stats ? stats.hidden_posts.toLocaleString() : "—"}
            helper="Removed from public pages"
            icon={EyeOff}
            iconClassName="bg-chart-5/10 text-chart-5"
            isLoading={stats === undefined}
          />
          <StatCard
            title="Avg. response time"
            value={stats ? formatHours(stats.avg_response_hours) : "—"}
            helper="Report to action, last 30 days"
            icon={Clock}
            iconClassName="bg-chart-4/10 text-chart-4"
            isLoading={stats === undefined}
          />
        </div>
      </section>

      <Card className="gap-0 rounded-xl py-0">
        <CardHeader className="flex flex-col gap-3 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Flag className="size-4 text-primary" aria-hidden />
              Reported posts
            </CardTitle>
            <CardDescription className="text-sm" aria-live="polite">
              {isLoading ? "Loading…" : `${total.toLocaleString()} ${total === 1 ? "post" : "posts"} ${status}`}
            </CardDescription>
          </div>
          <Tabs
            value={status}
            onValueChange={(v) => {
              setStatus(v as PostReportStatus);
              setOffset(0);
            }}
          >
            <TabsList aria-label="Report status">
              <TabsTrigger value="pending" className="cursor-pointer">Pending</TabsTrigger>
              <TabsTrigger value="resolved" className="cursor-pointer">Resolved</TabsTrigger>
              <TabsTrigger value="dismissed" className="cursor-pointer">Dismissed</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent className="px-0 py-0">
          <Table className="min-w-[680px]">
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Post</TableHead>
                <TableHead className="text-right">Reports</TableHead>
                <TableHead>Top reason</TableHead>
                <TableHead>Last reported</TableHead>
                <TableHead className="pr-4 text-right">
                  <span className="sr-only">Action</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i} className="hover:bg-transparent">
                    <TableCell className="pl-4">
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-[240px]" />
                        <Skeleton className="h-3 w-[100px]" />
                      </div>
                    </TableCell>
                    <TableCell><Skeleton className="ml-auto h-4 w-6" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-24 rounded-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell className="pr-4"><Skeleton className="ml-auto h-8 w-16" /></TableCell>
                  </TableRow>
                ))
              ) : groups.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5}>
                    <EmptyState
                      icon={ShieldCheck}
                      title={status === "pending" ? "All clear — nothing to review" : `No ${status} reports`}
                      description={
                        status === "pending"
                          ? "New reports from readers will appear here."
                          : "Try a different status tab."
                      }
                      actions={[
                        {
                          label: "Refresh",
                          variant: "outline",
                          onClick: () => setReloadKey((k) => k + 1),
                        },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                groups.map((g) => (
                  <TableRow key={g.post_id} className="hover:bg-muted/50">
                    <TableCell className="max-w-[340px] pl-4">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        {g.author_username && g.post_slug ? (
                          <Link
                            href={`/${g.author_username}/${g.post_slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group inline-flex min-w-0 items-center gap-1 rounded font-medium text-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                          >
                            <span className="truncate">{g.post_title || "(untitled)"}</span>
                            <ExternalLink className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
                            <span className="sr-only">(opens in a new tab)</span>
                          </Link>
                        ) : (
                          <span className="truncate font-medium">{g.post_title || "(untitled)"}</span>
                        )}
                        <span className="flex items-center gap-2 text-xs text-muted-foreground">
                          {g.author_username ? `@${g.author_username}` : "deleted author"}
                          {g.hidden_at && (
                            <Badge variant="secondary" className="gap-1">
                              <EyeOff className="size-3" aria-hidden /> Hidden
                            </Badge>
                          )}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{g.report_count}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={REASON_TONE[g.top_reason]}>
                        {reportReasonLabel(g.top_reason)}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      <time dateTime={g.last_reported_at} title={new Date(g.last_reported_at).toLocaleString()}>
                        {formatDistanceToNow(new Date(g.last_reported_at), { addSuffix: true })}
                      </time>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Button
                        size="sm"
                        variant={status === "pending" ? "default" : "outline"}
                        className="cursor-pointer"
                        onClick={() => setSelected(g)}
                        aria-label={`${status === "pending" ? "Review" : "View"} reports for ${g.post_title || "untitled post"}`}
                      >
                        {status === "pending" ? "Review" : "View"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {total > LIMIT && (
            <div
              className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row"
            >
              <p className="text-sm tabular-nums text-muted-foreground">
                Showing {offset + 1}–{Math.min(offset + LIMIT, total)} of {total.toLocaleString()}
              </p>
              <Paginate
                prev={() => setOffset((o) => Math.max(0, o - LIMIT))}
                next={() => setOffset((o) => (o + LIMIT < total ? o + LIMIT : o))}
                goToPage={(p: number) => setOffset(p * LIMIT)}
                limit={LIMIT}
                offset={offset}
                total={total}
                length={groups.length}
                currentPage={page - 1}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && closeReview()}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="pr-6">{selected?.post_title || "(untitled)"}</DialogTitle>
            <DialogDescription>
              {selected?.report_count} {selected?.report_count === 1 ? "report" : "reports"}
              {selected?.author_username ? ` · by @${selected.author_username}` : ""}
              {selected?.hidden_at ? " · currently hidden" : ""}
            </DialogDescription>
          </DialogHeader>

          <section aria-label="Reports" className="flex max-h-64 flex-col gap-2 overflow-y-auto" aria-busy={isLoadingDetail}>
            {isLoadingDetail ? (
              <>
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </>
            ) : reports.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-muted-foreground">
                No {status} reports for this post.
              </p>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="rounded-lg border border-border px-3 py-2">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium">{reportReasonLabel(r.reason)}</span>
                    <span className="text-xs text-muted-foreground">
                      {r.reporter?.username ? `@${r.reporter.username} · ` : ""}
                      {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  {r.details && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{r.details}</p>}
                </div>
              ))
            )}
          </section>

          {!isLoadingDetail && history.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <h3 className="text-sm font-medium">History</h3>
              <ul className="flex max-h-32 flex-col gap-1.5 overflow-y-auto text-sm">
                {history.map((h) => (
                  <li key={h.id} className="rounded-lg bg-muted/50 px-3 py-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        {h.admin?.username ? `@${h.admin.username} ` : "An admin "}
                        <span className="text-muted-foreground">{ACTION_LABEL[h.action].toLowerCase()}</span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(h.created_at), { addSuffix: true })}
                      </span>
                    </div>
                    {h.note && <p className="mt-0.5 text-xs italic text-muted-foreground">{h.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="moderation-note">
              Note <span className="text-muted-foreground">(optional, saved to the history)</span>
            </Label>
            <Textarea
              id="moderation-note"
              rows={2}
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <DialogFooter>
            {selected?.hidden_at ? (
              <Button variant="outline" className="cursor-pointer" disabled={busyAction !== null} onClick={() => moderate("unhide")}>
                {busyAction === "unhide" && spinner}
                Unhide post
              </Button>
            ) : status === "pending" ? (
              <>
                <Button variant="outline" className="cursor-pointer" disabled={busyAction !== null} onClick={() => moderate("dismiss")}>
                  {busyAction === "dismiss" && spinner}
                  Dismiss
                </Button>
                <Button variant="destructive" className="cursor-pointer" disabled={busyAction !== null} onClick={() => moderate("hide")}>
                  {busyAction === "hide" && spinner}
                  Hide post
                </Button>
              </>
            ) : (
              <Button variant="outline" className="cursor-pointer" onClick={closeReview}>
                Close
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
