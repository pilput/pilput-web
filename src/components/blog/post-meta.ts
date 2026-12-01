import { format } from "date-fns";
import type { Post } from "@/types/post";

/** Plain-text excerpt of the stored TipTap HTML. */
export function postExcerpt(post: Post, max: number): string {
  const plain = (post.body || "").replace(/(<([^>]+)>)/gi, " ").replace(/\s+/g, " ").trim();
  return plain.length > max ? `${plain.slice(0, max).trimEnd()}…` : plain;
}

/** List endpoints return a truncated body, so show views rather than an estimated reading time. */
export function postViews(post: Post): string {
  const n = post.view_count ?? 0;
  return `${n.toLocaleString()} ${n === 1 ? "view" : "views"}`;
}

export function postDate(post: Post, pattern = "MMM d, yyyy"): string {
  return post.created_at ? format(new Date(post.created_at), pattern) : "Draft";
}

export function postAuthor(post: Post): string {
  return post.user?.username || "anonymous";
}
