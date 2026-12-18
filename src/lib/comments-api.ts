/**
 * Dashboard comment management (PIL-38).
 *
 * Mirrors the axumbackend endpoints (main 83248cc):
 *   GET    /api/posts/me/comments                         list, `meta` pagination
 *          ?offset&limit(≤100)&post_id(uuid)&status(all|visible|hidden|spam|reported)&search(text, ≤200)
 *          each item has `reports: { pending, reasons[] }` (pending reports only)
 *   GET    /api/posts/me/comments/counts                  { all, visible, hidden, spam, reported }
 *          ?post_id&search (`reported` overlaps the status buckets)
 *   PATCH  /api/posts/{post_id}/comments/{id}/status      { status: visible|hidden|spam }
 *          hidden/spam also mark every pending report `reviewed`
 *   DELETE /api/posts/{post_id}/comments/{id}             soft delete; marks pending reports `reviewed`
 *   GET    /api/posts/{post_id}/comments/{id}/reports     reports (pending first, ≤100, no reporter)
 *   PATCH  /api/posts/{post_id}/comments/{id}/reports     { status: dismissed|reviewed } for ALL
 *          pending reports of the comment (409 when none is pending)
 *
 * `COMMENT_API_SUPPORTS` switches optional parts in one place:
 *   - `reports`: Reported filter, counts, badge, report details, dismiss.
 *   - `bulk`: no bulk endpoint yet, so one request per comment.
 *
 * Only this module knows the URLs and wire shapes; the UI uses the types below.
 */
import { apiClient, isHttpError } from "@/utils/fetch";
import { getToken } from "@/utils/Auth";
import type { UserBrief } from "@/types/post";

export const COMMENT_API_SUPPORTS = {
  reports: true,
  bulk: false,
} as const;

/** Stored moderation state (`post_comments.status`). */
export type CommentModerationStatus = "visible" | "hidden" | "spam";

/** Dashboard filter tabs. `reported` is a view, not a stored status. */
export type CommentFilter = "all" | "hidden" | "reported" | "spam";

export const COMMENT_FILTERS: readonly CommentFilter[] = ["all", "hidden", "reported", "spam"];

export function isCommentFilter(value: unknown): value is CommentFilter {
  return typeof value === "string" && (COMMENT_FILTERS as readonly string[]).includes(value);
}

export interface CommentPostSummary {
  id: string;
  title: string;
  slug: string;
}

/** Pending reports on a comment. */
export interface CommentReportSummary {
  /** Pending reports (one per reader). */
  count: number;
  /** Distinct pending reasons, most frequent first (the list has no per-reason counts). */
  reasons: string[];
}

export type CommentReportStatus = "pending" | "reviewed" | "dismissed";

/** One report, as the post owner sees it (the reporter is not disclosed). */
export interface CommentReport {
  id: string;
  comment_id: string;
  reason: string;
  details: string | null;
  status: CommentReportStatus;
  created_at: string;
  reviewed_at: string | null;
}

export interface ManagedComment {
  id: string;
  post_id: string;
  parent_comment_id: string | null;
  text: string;
  user: UserBrief | null;
  created_at: string | null;
  updated_at: string | null;
  status: CommentModerationStatus;
  moderated_at: string | null;
  post: CommentPostSummary | null;
  /** Null when nothing is pending. */
  reports: CommentReportSummary | null;
}

export type CommentCounts = Record<CommentFilter, number>;

export interface CommentListQuery {
  offset: number;
  limit: number;
  /** Post UUID; the backend does not accept a slug. */
  postId?: string;
  filter: CommentFilter;
  /** Matches the comment text only (backend `ILIKE`), not the author. */
  search?: string;
}

export interface CommentListResult {
  items: ManagedComment[];
  total: number;
}

type ApiEnvelope<T> = {
  data?: T;
  meta?: { total_items: number; offset: number; limit: number; total_pages: number };
};

type WireComment = Omit<ManagedComment, "reports" | "post" | "parent_comment_id" | "user"> & {
  parent_comment_id?: string | null;
  user?: UserBrief | null;
  post?: CommentPostSummary | null;
  reports?: { pending?: number; reasons?: string[] } | null;
};

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}` };
}

function normalize(c: WireComment): ManagedComment {
  return {
    ...c,
    parent_comment_id: c.parent_comment_id ?? null,
    user: c.user ?? null,
    post: c.post ?? null,
    reports:
      COMMENT_API_SUPPORTS.reports && c.reports && (c.reports.pending ?? 0) > 0
        ? { count: c.reports.pending ?? 0, reasons: c.reports.reasons ?? [] }
        : null,
  };
}

function filterParams(postId: string | undefined, search: string | undefined) {
  const q = search?.trim();
  return { post_id: postId || undefined, search: q ? q.slice(0, 200) : undefined };
}

export async function listManagedComments(
  query: CommentListQuery,
  signal?: AbortSignal,
): Promise<CommentListResult> {
  if (query.filter === "reported" && !COMMENT_API_SUPPORTS.reports) {
    return { items: [], total: 0 };
  }
  const res = await apiClient.get<ApiEnvelope<WireComment[]>>("/api/posts/me/comments", {
    params: {
      offset: query.offset,
      limit: query.limit,
      status: query.filter === "all" ? undefined : query.filter,
      ...filterParams(query.postId, query.search),
    },
    headers: authHeaders(),
    signal,
  });
  const items = Array.isArray(res.data?.data) ? res.data.data.map(normalize) : [];
  return { items, total: res.data?.meta?.total_items ?? items.length };
}

/** Per-filter counts for the tabs, with the same post/search filters as the list. */
export async function fetchCommentCounts(
  filters: { postId?: string; search?: string },
  signal?: AbortSignal,
): Promise<CommentCounts> {
  const res = await apiClient.get<
    ApiEnvelope<{ all: number; visible: number; hidden: number; spam: number; reported?: number }>
  >("/api/posts/me/comments/counts", {
    params: filterParams(filters.postId, filters.search),
    headers: authHeaders(),
    signal,
  });
  const d = res.data?.data;
  return {
    all: d?.all ?? 0,
    hidden: d?.hidden ?? 0,
    spam: d?.spam ?? 0,
    reported: COMMENT_API_SUPPORTS.reports ? (d?.reported ?? 0) : 0,
  };
}

/** Sidebar badge: comments with open reports across all of the caller's posts. */
export async function fetchPendingReportedCount(signal?: AbortSignal): Promise<number> {
  if (!COMMENT_API_SUPPORTS.reports) return 0;
  const counts = await fetchCommentCounts({}, signal);
  return counts.reported;
}

/** Every id matching a filter ("Select all n"); pages through the list endpoint. */
export async function listAllMatchingComments(
  query: Omit<CommentListQuery, "offset" | "limit">,
  signal?: AbortSignal,
): Promise<ManagedComment[]> {
  const limit = 100;
  const all: ManagedComment[] = [];
  for (let offset = 0; ; offset += limit) {
    const page = await listManagedComments({ ...query, offset, limit }, signal);
    all.push(...page.items);
    if (page.items.length < limit || all.length >= page.total) return all;
  }
}

export type CommentRef = Pick<ManagedComment, "id" | "post_id">;

export async function setCommentStatus(
  comment: CommentRef,
  status: CommentModerationStatus,
): Promise<void> {
  await apiClient.patch(
    `/api/posts/${comment.post_id}/comments/${comment.id}/status`,
    { status },
    { headers: authHeaders() },
  );
}

export async function deleteManagedComment(comment: CommentRef): Promise<void> {
  await apiClient.delete(`/api/posts/${comment.post_id}/comments/${comment.id}`, {
    headers: authHeaders(),
  });
}

/** Every report on a comment, pending first (post owner or admin). */
export async function listCommentReports(
  comment: CommentRef,
  signal?: AbortSignal,
): Promise<CommentReport[]> {
  const res = await apiClient.get<ApiEnvelope<(Omit<CommentReport, "details"> & { details?: string | null })[]>>(
    `/api/posts/${comment.post_id}/comments/${comment.id}/reports`,
    { headers: authHeaders(), signal },
  );
  return (res.data?.data ?? []).map((r) => ({ ...r, details: r.details ?? null }));
}

/**
 * Closes every pending report on the comment without changing the comment.
 * There is no per-report review: the backend resolves all pending reports at once.
 * A 409 ("no pending reports") counts as done.
 */
export async function resolveCommentReports(
  comment: CommentRef,
  status: "dismissed" | "reviewed" = "dismissed",
): Promise<void> {
  if (!COMMENT_API_SUPPORTS.reports) {
    throw new Error("Comment reports are not supported by the API yet");
  }
  try {
    await apiClient.patch(
      `/api/posts/${comment.post_id}/comments/${comment.id}/reports`,
      { status },
      { headers: authHeaders() },
    );
  } catch (error) {
    if (isHttpError(error) && error.response.status === 409) return;
    throw error;
  }
}

/**
 * Runs `action` for every comment, a few at a time (no bulk endpoint yet).
 * Returns the comments that failed.
 */
export async function forEachComment<T extends CommentRef>(
  comments: T[],
  action: (comment: T) => Promise<void>,
  concurrency = 4,
): Promise<T[]> {
  const failed: T[] = [];
  let next = 0;
  async function worker() {
    while (next < comments.length) {
      const comment = comments[next++];
      try {
        await action(comment);
      } catch {
        failed.push(comment);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, comments.length) }, worker));
  return failed;
}

/** The caller's posts for the post picker (title search, newest first). */
export async function listMyPostsForPicker(
  search: string | undefined,
  signal?: AbortSignal,
): Promise<CommentPostSummary[]> {
  const res = await apiClient.get<
    ApiEnvelope<{ id: string; title: string | null; slug: string | null }[]>
  >("/api/posts/me", {
    params: { limit: 100, offset: 0, search: search?.trim() || undefined },
    headers: authHeaders(),
    signal,
  });
  return (res.data?.data ?? [])
    .filter((p) => p.slug)
    .map((p) => ({ id: p.id, title: p.title || "Untitled post", slug: p.slug as string }));
}
