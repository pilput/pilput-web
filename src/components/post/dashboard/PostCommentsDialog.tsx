"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, MessageSquare, RefreshCw, Trash2, User as UserIcon } from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient, isHttpError } from "@/utils/fetch";
import { getToken } from "@/utils/Auth";
import { getProfilePicture } from "@/utils/getImage";
import { toast } from "sonner";
import type { Comment, Post } from "@/types/post";

const PostCommentsDialog = ({
  post,
  open,
  onOpenChange,
}: {
  post: Post;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const loading = open && comments === null;

  useEffect(() => {
    if (!open) {
      return;
    }
    let ignore = false;

    apiClient
      .get<{
        success: boolean;
        data: Comment[];
      }>(`/api/posts/${post.id}/comments`)
      .then(({ data }) => {
        if (!ignore) {
          setLoadError(false);
          setComments(Array.isArray(data?.data) ? data.data : []);
        }
      })
      .catch((error) => {
        if (!ignore) {
          console.error("Failed to fetch comments:", error);
          toast.error("Failed to load comments");
          setLoadError(true);
          setComments([]);
        }
      });

    return () => {
      ignore = true;
    };
  }, [open, post.id, reloadKey]);

  const retryLoad = () => {
    setLoadError(false);
    setComments(null);
    setReloadKey((k) => k + 1);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setComments(null);
      setLoadError(false);
      setConfirmingId(null);
    }
    onOpenChange(newOpen);
  };

  const onDeleteComment = async (commentId: string) => {
    setDeletingId(commentId);
    const toastId = toast.loading("Deleting comment...");
    try {
      await apiClient.delete(`/api/posts/${post.id}/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      toast.success("Comment deleted", { id: toastId });
      setComments((prev) => (prev ? prev.filter((c) => c.id !== commentId) : []));
    } catch (error) {
      const message = isHttpError(error)
        ? (error.response?.data as { message?: string })?.message ??
          "Failed to delete comment"
        : "Failed to delete comment";
      toast.error(message, { id: toastId });
    } finally {
      setDeletingId(null);
      setConfirmingId(null);
    }
  };

  const count = comments?.length ?? 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[95vw] sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="size-4 text-muted-foreground" aria-hidden />
            Comments
            {!loading && !loadError && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                {count}
              </span>
            )}
          </DialogTitle>
          <DialogDescription className="truncate">
            {post.title || "Untitled post"}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-2 overflow-y-auto pr-1" aria-busy={loading}>
          {loading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-start gap-3 rounded-lg border border-border p-3">
                  <Skeleton className="size-8 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center"
            >
              <AlertCircle className="size-6 text-destructive" aria-hidden />
              <p className="text-sm text-foreground">Couldn&apos;t load comments.</p>
              <Button variant="outline" size="sm" className="cursor-pointer" onClick={retryLoad}>
                <RefreshCw className="size-3.5" aria-hidden />
                Retry
              </Button>
            </div>
          ) : !comments || comments.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-8 text-center">
              <MessageSquare className="size-6 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium text-foreground">No comments yet</p>
              <p className="text-xs text-muted-foreground">
                Comments from readers will appear here.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {comments.map((comment) => {
                const author = comment.user?.username ? `@${comment.user.username}` : "Anonymous";
                const isConfirming = confirmingId === comment.id;
                const isDeleting = deletingId === comment.id;
                return (
                  <li
                    key={comment.id}
                    className="flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-3"
                  >
                    <Avatar className="shrink-0">
                      <AvatarImage
                        src={getProfilePicture(comment.user?.image ?? "")}
                        alt={comment.user?.username || "Anonymous"}
                      />
                      <AvatarFallback>
                        <UserIcon className="size-4" aria-hidden />
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="text-sm font-medium">{author}</span>
                        {comment.created_at && (
                          <time
                            dateTime={comment.created_at}
                            className="text-xs tabular-nums text-muted-foreground"
                          >
                            {format(new Date(comment.created_at), "MMM d, yyyy · HH:mm")}
                          </time>
                        )}
                      </div>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-foreground">
                        {comment.text}
                      </p>
                      {isConfirming && (
                        <div
                          role="alert"
                          className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-2.5 py-2 text-xs"
                        >
                          <span className="mr-auto text-foreground">
                            Delete this comment? This can&apos;t be undone.
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="cursor-pointer"
                            onClick={() => setConfirmingId(null)}
                            disabled={isDeleting}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            className="cursor-pointer"
                            onClick={() => onDeleteComment(comment.id)}
                            disabled={isDeleting}
                          >
                            {isDeleting && (
                              <Loader2 className="size-3.5 motion-safe:animate-spin" aria-hidden />
                            )}
                            Delete
                          </Button>
                        </div>
                      )}
                    </div>
                    {!isConfirming && (
                      <Button
                        variant="ghost"
                        size="icon-lg"
                        className="shrink-0 cursor-pointer text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        disabled={deletingId !== null}
                        onClick={() => setConfirmingId(comment.id)}
                        aria-label={`Delete comment by ${author}`}
                      >
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PostCommentsDialog;
