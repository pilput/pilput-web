"use client";
import React, { useEffect, useState } from "react";
import { getToken } from "@/utils/Auth";
import { getProfilePicture } from "@/utils/getImage";
import { formatDistanceToNow } from "date-fns";
import { MessageCircle, User, Edit3, LogIn, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { apiClient, isHttpError } from "@/utils/fetch";
import { toastSpamRejection } from "@/utils/spam";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface CommentData {
  id: string;
  post_id: string;
  parent_comment_id: string | null;
  text: string;
  user: {
    id: string;
    username: string | null;
    image: string | null;
  } | null;
  created_at: string | null;
  updated_at: string | null;
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const Comment = ({ postId }: { postId: string }) => {
  const [comment, setcomment] = useState<string>("");
  const [comments, setcomments] = useState<CommentData[]>([]);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [token, setToken] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const COMMENTS_PER_PAGE = 20;

  // Fetch comments from API with pagination
  const fetchComments = React.useCallback(async (page: number = currentPage) => {
    try {
      setIsLoading(true);
      const offset = (page - 1) * COMMENTS_PER_PAGE;
      const response = await apiClient.get(
        `/api/posts/${postId}/comments`,
        {
          params: {
            limit: COMMENTS_PER_PAGE,
            offset: offset,
            page: page,
          }
        }
      );
      console.log("Response data:", response.data);

      const isSuccess = response.data.success || response.status === 200;
      if (isSuccess) {
        // Ensure data is an array
        const commentsData = Array.isArray(response.data.data)
          ? response.data.data
          : [];
        console.log("Comments array:", commentsData);
        setcomments(commentsData);
        
        // Set pagination metadata
        if (response.data.meta) {
          const meta = response.data.meta;
          const totalItems = meta.total_items ?? meta.total ?? meta.totalItems ?? commentsData.length;
          const limitVal = meta.limit ?? COMMENTS_PER_PAGE;
          const offsetVal = meta.offset ?? (page - 1) * limitVal;
          const calculatedPage = meta.page ?? (Math.floor(offsetVal / limitVal) + 1);
          const totalPages = meta.totalPages ?? meta.total_pages ?? Math.max(1, Math.ceil(totalItems / limitVal));

          setPagination({
            page: calculatedPage,
            limit: limitVal,
            total: totalItems,
            totalPages: totalPages,
          });
        } else {
          setPagination({
            page: page,
            limit: COMMENTS_PER_PAGE,
            total: commentsData.length,
            totalPages: 1,
          });
        }
      } else {
        setcomments([]);
        setPagination(null);
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
      toast.error("Failed to load comments");
      setcomments([]);
      setPagination(null);
    } finally {
      setIsLoading(false);
    }
  }, [postId, currentPage]);

  useEffect(() => {
    const fetchTokenAndComments = async () => {
      try {
        const authToken = await getToken();
        const tokenString = Array.isArray(authToken) ? authToken[0] : authToken;
        setToken(tokenString || "");
        setIsLoggedIn(!!tokenString);
      } catch (error) {
        console.error("Error getting token:", error);
        setToken("");
        setIsLoggedIn(false);
      }

      // Fetch comments on component mount or page change
      await fetchComments(currentPage);
    };

    fetchTokenAndComments();
  }, [currentPage, fetchComments]);

  // Manual refresh handler
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchComments(currentPage);
    setIsRefreshing(false);
    toast.success("Comments refreshed");
  };

  // Pagination handlers
  const handleNextPage = () => {
    if (pagination && currentPage < pagination.totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  async function sendComment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!isLoggedIn) {
      toast.error("Please log in to comment");
      return;
    }

    if (!comment.trim()) {
      toast.error("Comment cannot be empty");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await apiClient.post(
        `/api/posts/${postId}/comments`,
        {
          text: comment.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const isSuccess = response.data.success || response.status === 201 || response.status === 200;
      if (isSuccess) {
        toast.success("Comment posted successfully");
        setcomment("");
        // Reset to page 1 and refresh comments to show the new comment
        setCurrentPage(1);
        await fetchComments(1);
      } else {
        toast.error(response.data.message || "Failed to post comment");
      }
    } catch (error) {
      console.error("Error sending comment:", error);
      if (toastSpamRejection(error)) {
        return;
      }
      const data = isHttpError(error)
        ? (error.response.data as { message?: string } | undefined)
        : undefined;
      toast.error(data?.message || "Failed to post comment. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      {/* Toolbar: the section heading lives on the page */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Share your thoughts and join the conversation.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing || isLoading}
          className="h-10 gap-2 cursor-pointer sm:h-8"
        >
          <RefreshCw
            className={`w-4 h-4 ${isRefreshing ? "motion-safe:animate-spin" : ""}`}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {/* Comments List */}
      <div className="space-y-4 mb-6" aria-live="polite" aria-busy={isLoading}>
        {isLoading ? (
          <Card>
            <CardContent className="p-8 text-center">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 motion-safe:animate-pulse">
                <MessageCircle className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
              </div>
              <p className="text-muted-foreground text-sm">
                Loading comments...
              </p>
            </CardContent>
          </Card>
        ) : comments.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              {/* Add a comment button for logged-in users */}
              {isLoggedIn ? (
                <Button
                  onClick={() => {
                    const input = document.getElementById("comment-text");
                    input?.scrollIntoView({
                      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                        ? "auto"
                        : "smooth",
                      block: "center",
                    });
                    input?.focus({ preventScroll: true });
                  }}
                  className="mb-4 cursor-pointer"
                >
                  Add Comment
                </Button>
              ) : null}
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
              </div>
              <CardTitle className="mb-2">No comments yet</CardTitle>
              <p className="text-muted-foreground text-sm">
                Be the first to share your thoughts about this article.
              </p>
            </CardContent>
          </Card>
        ) : (
          comments.map((data) => (
            <Card key={data.id} id={`comment-${data.id}`} className="mb-4 scroll-mt-24" role="article" aria-label={`Comment by ${data.user?.username || "Anonymous User"}`}>
              <CardContent className="p-6">
                <div className="flex gap-4">
                  {/* Avatar */}
                  <Avatar className="shrink-0">
                    <AvatarImage
                      src={getProfilePicture(data.user?.image ?? "")}
                      alt={data.user?.username || "Anonymous User"}
                    />
                    <AvatarFallback>
                      <User className="w-5 h-5" />
                    </AvatarFallback>
                  </Avatar>

                  {/* Comment Content */}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mb-2">
                      <span className="font-semibold text-foreground">
                        {data.user?.username || "Anonymous User"}
                      </span>
                      {data.created_at ? (
                        <time dateTime={data.created_at} className="text-sm text-muted-foreground">
                          {formatDistanceToNow(new Date(data.created_at), {
                            addSuffix: true,
                          })}
                        </time>
                      ) : (
                        <span className="text-sm text-muted-foreground">Just now</span>
                      )}
                    </div>
                    <p className="text-foreground/90 leading-relaxed whitespace-pre-line wrap-break-word">
                      {data.text}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <nav aria-label="Comment pages" className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm text-muted-foreground">
                Showing page {pagination.page} of {pagination.totalPages} (
                {pagination.total} total comments)
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrevPage}
                  disabled={currentPage === 1 || isLoading}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" aria-hidden="true" />
                  Previous
                </Button>

                {/* Page numbers */}
                <div className="flex items-center gap-1">
                  {Array.from(
                    { length: Math.min(5, pagination.totalPages) },
                    (_, i) => {
                      let pageNum;
                      if (pagination.totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= pagination.totalPages - 2) {
                        pageNum = pagination.totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }

                      return (
                        <Button
                          key={pageNum}
                          variant={
                            currentPage === pageNum ? "default" : "outline"
                          }
                          size="sm"
                          onClick={() => handlePageChange(pageNum)}
                          disabled={isLoading}
                          aria-label={`Page ${pageNum}`}
                          aria-current={currentPage === pageNum ? "page" : undefined}
                          className="w-9 h-9 p-0 cursor-pointer"
                        >
                          {pageNum}
                        </Button>
                      );
                    },
                  )}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNextPage}
                  disabled={currentPage === pagination.totalPages || isLoading}
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
                </Button>
              </div>
            </nav>
          </CardContent>
        </Card>
      )}

      {/* Comment Input Form or Login Prompt */}
      {isLoggedIn ? (
        <Card id="comment-input">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-primary/10 text-primary rounded-lg flex items-center justify-center">
                <Edit3 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-lg">Add Comment</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Share your thoughts
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={sendComment} className="space-y-3">
              <div className="flex gap-3">
                <Avatar className="shrink-0">
                  <AvatarFallback>
                    <User className="w-5 h-5" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <label htmlFor="comment-text" className="sr-only">
                    Your comment
                  </label>
                  <Textarea
                    id="comment-text"
                    value={comment}
                    required
                    onChange={(e) => setcomment(e.target.value)}
                    placeholder="Write your comment..."
                    rows={3}
                    disabled={isSubmitting}
                  />
                  <div className="flex flex-wrap justify-between items-center gap-3 mt-3">
                    <span className="text-sm text-muted-foreground">
                      Be respectful and constructive
                    </span>
                    <Button
                      type="submit"
                      disabled={!comment.trim() || isSubmitting}
                      aria-busy={isSubmitting}
                      className="h-10 cursor-pointer"
                    >
                      {isSubmitting ? "Posting..." : "Post Comment"}
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="text-center py-8">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <LogIn className="w-8 h-8 text-muted-foreground" aria-hidden="true" />
            </div>
            <CardTitle className="mb-2">Join the Discussion</CardTitle>
            <p className="text-muted-foreground text-sm mb-6">
              Please log in to share your thoughts and engage with the
              community.
            </p>
            <div className="flex gap-3 justify-center">
              <Button render={<Link href="/login" />} nativeButton={false}>
                Log In
              </Button>
              <Button
                variant="outline"
                render={<Link href="/register" />}
                nativeButton={false}
              >
                Sign Up
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Comment;
