"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Loader2,
  MoreHorizontal,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getProfilePicture } from "@/utils/getImage";
import { Config } from "@/utils/getConfig";
import { reportReasonLabel } from "@/types/post-report";
import {
  listCommentReports,
  type CommentModerationStatus,
  type CommentReport,
  type ManagedComment,
} from "@/lib/comments-api";

/** "just now", "5m ago", "2h ago", "Yesterday", "3 days ago", then the date. */
export function relativeDate(iso: string | null, now = Date.now()): string {
  if (!iso) return "—";
  const date = new Date(iso);
  const diff = Math.max(0, now - date.getTime());
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return format(date, "MMM d, yyyy");
}

export function CommentDate({ iso, className }: { iso: string | null; className?: string }) {
  if (!iso) return <span className={className}>—</span>;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <time dateTime={iso} tabIndex={0} className={cn("cursor-default rounded-sm", className)}>
            {relativeDate(iso)}
          </time>
        }
      />
      <TooltipContent>{format(new Date(iso), "EEEE, MMM d, yyyy 'at' HH:mm")}</TooltipContent>
    </Tooltip>
  );
}

export function CommentStatusBadge({ comment }: { comment: ManagedComment }) {
  const reports = comment.reports?.count ?? 0;
  if (comment.status === "spam") {
    return <Badge className="bg-destructive-subtle font-semibold text-destructive">Spam</Badge>;
  }
  if (comment.status === "hidden") {
    return <Badge className="bg-muted font-semibold text-muted-foreground">Hidden</Badge>;
  }
  if (reports > 0) {
    return (
      <Badge className="bg-warning-subtle font-semibold text-warning">
        Reported · {reports}
        <span className="sr-only"> {reports === 1 ? "report" : "reports"}</span>
      </Badge>
    );
  }
  return (
    <Badge variant="secondary" className="font-semibold">
      Visible
    </Badge>
  );
}

function initials(name: string) {
  return name
    .replace(/[^\p{L}\p{N}_ ]/gu, "")
    .split(/[\s_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";
}

/** Avatar, author and "on <post>" link. */
export function CommentAuthorLine({
  comment,
  ownerUsername,
}: {
  comment: ManagedComment;
  ownerUsername: string;
}) {
  const name = comment.user?.username || "Deleted user";
  const post = comment.post;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
      <Avatar size="sm" className="size-7">
        {comment.user?.image && <AvatarImage src={getProfilePicture(comment.user.image)} alt="" />}
        <AvatarFallback className="bg-card text-[10px] font-semibold text-foreground">
          {initials(name)}
        </AvatarFallback>
      </Avatar>
      <span className="font-semibold text-foreground">{name}</span>
      {post && ownerUsername && (
        <>
          <span className="text-muted-foreground" aria-hidden>
            ·
          </span>
          <span className="min-w-0 text-muted-foreground">
            on{" "}
            <Link
              href={`/${ownerUsername}/${post.slug}`}
              className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {post.title}
            </Link>
          </span>
        </>
      )}
    </div>
  );
}

type ReportDetails = { key: string; reports: CommentReport[] | null };

/**
 * "Reported by n readers · Spam (2) · Other (1)". With `detailed`, the pending
 * reports are fetched for per-reason counts and the readers' notes; otherwise
 * the list summary (reasons without counts) is used.
 */
export function ReportSummaryLine({
  comment,
  detailed = false,
}: {
  comment: ManagedComment;
  detailed?: boolean;
}) {
  const summary = comment.reports;
  const key = `${comment.id}:${summary?.count ?? 0}`;
  const [details, setDetails] = useState<ReportDetails | null>(null);

  useEffect(() => {
    if (!detailed || !summary?.count) return;
    const controller = new AbortController();
    listCommentReports(comment, controller.signal)
      .then((reports) => setDetails({ key, reports }))
      .catch(() => {
        if (!controller.signal.aborted) setDetails({ key, reports: null });
      });
    return () => controller.abort();
    // `key` covers the comment id and the pending count.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailed, key]);

  if (!summary || summary.count === 0) return null;

  const pending =
    details?.key === key && details.reports
      ? details.reports.filter((r) => r.status === "pending")
      : null;
  const reasons: { reason: string; count: number | null }[] = pending
    ? Object.entries(
        pending.reduce<Record<string, number>>((acc, r) => {
          acc[r.reason] = (acc[r.reason] ?? 0) + 1;
          return acc;
        }, {}),
      )
        .sort((a, b) => b[1] - a[1])
        .map(([reason, count]) => ({ reason, count }))
    : summary.reasons.map((reason) => ({ reason, count: null }));
  const notes = pending?.filter((r) => r.details) ?? [];

  return (
    <div className="min-w-0 space-y-1.5">
      <p className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
        <Flag className="size-3.5 shrink-0 text-warning" aria-hidden />
        <span>
          Reported by {summary.count} {summary.count === 1 ? "reader" : "readers"}
          {reasons.map((r) => (
            <span key={r.reason}>
              {" · "}
              {reportReasonLabel(r.reason)}
              {r.count !== null && ` (${r.count})`}
            </span>
          ))}
        </span>
      </p>
      {notes.length > 0 && (
        <details className="group/notes pl-5.5 text-sm">
          <summary className="w-fit cursor-pointer rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            {notes.length === 1 ? "1 note from a reader" : `${notes.length} notes from readers`}
          </summary>
          <ul className="mt-1.5 space-y-1.5">
            {notes.map((r) => (
              <li key={r.id} className="rounded-md bg-muted/60 px-3 py-2 text-foreground">
                <span className="font-medium">{reportReasonLabel(r.reason)}:</span>{" "}
                <span className="break-words">{r.details}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export type RowAction =
  | { type: "status"; status: CommentModerationStatus }
  | { type: "dismiss" }
  | { type: "delete" };

export function commentUrl(ownerUsername: string, comment: ManagedComment) {
  if (!comment.post) return null;
  const base = Config.mainbaseurl.replace(/\/$/, "");
  return `${base}/${ownerUsername}/${comment.post.slug}#comment-${comment.id}`;
}

export function CommentRowMenu({
  comment,
  ownerUsername,
  onAction,
}: {
  comment: ManagedComment;
  ownerUsername: string;
  onAction: (action: RowAction) => void;
}) {
  const reported = (comment.reports?.count ?? 0) > 0;
  const url = commentUrl(ownerUsername, comment);
  const author = comment.user?.username || "deleted user";

  async function copyLink() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy the link");
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="cursor-pointer text-muted-foreground hover:text-foreground"
            aria-label={`Actions for comment by ${author}`}
          >
            <MoreHorizontal className="size-4" aria-hidden />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuItem
            disabled={!comment.post || !ownerUsername}
            render={
              <Link
                href={`/${ownerUsername}/${comment.post?.slug ?? ""}#comment-${comment.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex cursor-pointer items-center"
              >
                <ExternalLink className="size-4" aria-hidden />
                <span>View in post</span>
                <span className="sr-only">(opens in a new tab)</span>
              </Link>
            }
          />
          <DropdownMenuItem className="cursor-pointer" disabled={!url} onClick={copyLink}>
            <Copy className="size-4" aria-hidden />
            Copy link
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          {comment.status === "hidden" ? (
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => onAction({ type: "status", status: "visible" })}
            >
              <Eye className="size-4" aria-hidden />
              Unhide comment
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => onAction({ type: "status", status: "hidden" })}
            >
              <EyeOff className="size-4" aria-hidden />
              Hide comment
            </DropdownMenuItem>
          )}
          {comment.status === "spam" ? (
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => onAction({ type: "status", status: "visible" })}
            >
              <ShieldCheck className="size-4" aria-hidden />
              Not spam
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className="cursor-pointer"
              onClick={() => onAction({ type: "status", status: "spam" })}
            >
              <ShieldAlert className="size-4" aria-hidden />
              Mark as spam
            </DropdownMenuItem>
          )}
          {reported && (
            <DropdownMenuItem className="cursor-pointer" onClick={() => onAction({ type: "dismiss" })}>
              <X className="size-4" aria-hidden />
              Dismiss reports
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="cursor-pointer"
          onClick={() => onAction({ type: "delete" })}
        >
          <Trash2 className="size-4" aria-hidden />
          Delete comment
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Permanent delete confirmation; a bottom sheet below 768px. */
export function DeleteCommentsDialog({
  count,
  open,
  deleting,
  onOpenChange,
  onConfirm,
}: {
  count: number;
  open: boolean;
  deleting: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const noun = count === 1 ? "comment" : `${count.toLocaleString()} comments`;
  const confirmLabel = count === 1 ? "Delete comment" : `Delete ${noun}`;
  return (
    <Dialog open={open} onOpenChange={(next) => !deleting && onOpenChange(next)}>
      <DialogContent
        showCloseButton={false}
        initialFocus={cancelRef}
        className={cn(
          "gap-5 sm:max-w-[440px]",
          // Bottom sheet on phones.
          "max-md:top-auto max-md:bottom-0 max-md:max-w-full max-md:translate-y-0 max-md:rounded-b-none max-md:pb-[max(1.5rem,env(safe-area-inset-bottom))]",
          "max-md:data-open:slide-in-from-bottom-8 max-md:data-open:zoom-in-100",
        )}
      >
        <DialogHeader className="gap-3">
          <div
            className="flex size-10 items-center justify-center rounded-full bg-destructive-subtle text-destructive"
            aria-hidden
          >
            <Trash2 className="size-4" />
          </div>
          <DialogTitle className="text-lg font-semibold">
            {count === 1 ? "Delete this comment?" : `Delete ${noun}?`}
          </DialogTitle>
          <DialogDescription className="leading-relaxed">
            This permanently deletes {count === 1 ? "the comment and its" : "the selected comments and their"}{" "}
            replies. Commenters won&apos;t be notified. This can&apos;t be undone. To keep{" "}
            {count === 1 ? "it" : "them"} out of sight instead, hide {count === 1 ? "it" : "them"}.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="max-md:gap-2">
          <Button
            ref={cancelRef}
            variant="outline"
            className="h-10 cursor-pointer"
            onClick={() => onOpenChange(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            className="h-10 cursor-pointer bg-destructive text-destructive-foreground hover:bg-destructive-hover"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
            {deleting ? "Deleting…" : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
