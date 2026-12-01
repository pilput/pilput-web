import Link from "next/link";
import { useState } from "react";
import { MoreHorizontal, Eye, Trash2, Send, Edit, MessageSquare, EyeOff, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { apiClient } from "@/utils/fetch";
import { toast } from "sonner";
import { getToken } from "@/utils/Auth";
import type { Post } from "@/types/post";
import PostCommentsDialog from "@/components/post/dashboard/PostCommentsDialog";

const ActionComponent = ({
  post,
  refetchPosts,
}: {
  post: Post;
  refetchPosts: () => void;
}) => {
  const [showCommentsDialog, setShowCommentsDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const onPublish = async () => {
    const id = toast.loading("Updating publish...");
    try {
      await apiClient.put(
        `/api/posts/me/${post.id}`,
        {
          published: !post.published,
        },
        { headers: { Authorization: `Bearer ${getToken()}` } }
      );
      refetchPosts();
      toast.success("Publish status updated", { id });
    } catch (error) {
      console.log(error);
      toast.error("Failed to update publish status", { id });
    }
  };

  const onDelete = async () => {
    setIsDeleting(true);
    const id = toast.loading("Deleting...");
    try {
      await apiClient.delete(`/api/posts/me/${post.id}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      toast.success("Post deleted successfully", { id });
      setShowDeleteDialog(false);
      refetchPosts();
    } catch (error) {
      console.log(error);
      toast.error("Failed to delete post", { id });
    } finally {
      setIsDeleting(false);
    }
  };
  const postTitle = post.title || "Untitled post";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-lg"
              className="cursor-pointer text-muted-foreground hover:text-foreground"
              aria-label={`Actions for ${postTitle}`}
            >
              <MoreHorizontal className="size-4" aria-hidden />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuItem
            render={
              <Link
                href={`/dashboard/posts/edit/${post.id}`}
                className="flex cursor-pointer items-center"
              >
                <Edit className="size-4" aria-hidden />
                <span>Edit</span>
              </Link>
            }
          />
          <DropdownMenuItem
            disabled={!post.user?.username}
            render={
              <Link
                href={`/${post.user?.username ?? ""}/${post.slug || ""}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex cursor-pointer items-center"
              >
                <Eye className="size-4" aria-hidden />
                <span>View</span>
                <span className="sr-only">(opens in a new tab)</span>
              </Link>
            }
          />
          <DropdownMenuItem className="cursor-pointer" onClick={onPublish}>
            {post.published ? (
              <EyeOff className="size-4" aria-hidden />
            ) : (
              <Send className="size-4" aria-hidden />
            )}
            {post.published ? <span>Unpublish</span> : <span>Publish</span>}
          </DropdownMenuItem>
          <DropdownMenuItem
            className="cursor-pointer"
            onClick={() => setShowCommentsDialog(true)}
          >
            <MessageSquare className="size-4" aria-hidden />
            <span>Comments</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            className="cursor-pointer"
            onClick={() => setShowDeleteDialog(true)}
          >
            <Trash2 className="size-4" aria-hidden />
            <span>Delete…</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={showDeleteDialog} onOpenChange={(open) => !isDeleting && setShowDeleteDialog(open)}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this post?</DialogTitle>
            <DialogDescription>
              <span className="font-medium text-foreground">&ldquo;{postTitle}&rdquo;</span> will be
              permanently deleted, along with its comments and stats. This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              className="h-10 cursor-pointer"
              onClick={() => setShowDeleteDialog(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="h-10 cursor-pointer"
              onClick={onDelete}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
              {isDeleting ? "Deleting…" : "Delete post"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PostCommentsDialog
        post={post}
        open={showCommentsDialog}
        onOpenChange={setShowCommentsDialog}
      />
    </>
  );
};

export default ActionComponent;
