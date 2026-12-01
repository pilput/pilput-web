import Link from "next/link";
import { format } from "date-fns";
import { Bookmark, Heart, MessageCircle } from "lucide-react";
import PostCoverFallback from "@/components/post/PostCoverFallback";
import {
  getPostBookmarkCount,
  getPostLikesCount,
  type Post,
} from "@/types/post";
import { getUrlImage } from "@/utils/getImage";
import { CalendarIcon } from "@/components/icons/TimeIcons";

const plainText = (post: Post) =>
  (post.body || "").replace(/(<([^>]+)>)/gi, " ").replace(/\s+/g, " ").trim();

const readingMinutes = (text: string) =>
  Math.max(1, Math.round(text.split(" ").filter(Boolean).length / 200));

const postDate = (post: Post) => {
  const raw = post.published_at || post.created_at;
  return raw ? format(new Date(raw), "MMM d, yyyy") : "Draft";
};

function Meta({ post, minutes }: { post: Post; minutes: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <CalendarIcon className="h-3.5 w-3.5" aria-hidden />
      {postDate(post)} · {minutes} min read
    </span>
  );
}

function Counts({ post, bookmarks = false }: { post: Post; bookmarks?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3 text-xs font-medium text-muted-foreground">
      <span className="inline-flex items-center gap-1" title="Likes">
        <Heart className="h-3.5 w-3.5" aria-hidden />
        {getPostLikesCount(post).toLocaleString()}
      </span>
      {bookmarks && (
        <span className="inline-flex items-center gap-1" title="Bookmarks">
          <Bookmark className="h-3.5 w-3.5" aria-hidden />
          {getPostBookmarkCount(post).toLocaleString()}
        </span>
      )}
      <span className="inline-flex items-center gap-1" title="Comments">
        <MessageCircle className="h-3.5 w-3.5" aria-hidden />
        {(post.comments_count ?? 0).toLocaleString()}
      </span>
    </span>
  );
}

function TagPills({ post, max = 2 }: { post: Post; max?: number }) {
  const tags = (post.tags || []).slice(0, max);
  if (tags.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tags.map((tag) => (
        <Link
          key={tag.name}
          href={`/tags/${encodeURIComponent(tag.name)}`}
          className="relative z-10 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-[11px] font-bold text-primary transition-colors hover:bg-primary/10"
        >
          #{tag.name}
        </Link>
      ))}
    </div>
  );
}

function Cover({ post, className }: { post: Post; className: string }) {
  return post.photo_url ? (
    <div className={`relative overflow-hidden ${className}`}>
      <img
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        src={getUrlImage(post.photo_url)}
        alt=""
        loading="lazy"
        decoding="async"
      />
    </div>
  ) : (
    <PostCoverFallback post={post} className={className} />
  );
}

/** The newest post, shown large at the top of the writer's first page. */
export function FeaturedPostCard({ post }: { post: Post }) {
  const text = plainText(post);
  const href = `/${post.user?.username || "anonymous"}/${post.slug || ""}`;
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border/70 bg-card transition-shadow hover:shadow-lg">
      <Cover post={post} className="aspect-16/7 border-b border-border/60" />
      <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-primary backdrop-blur">
        Latest
      </span>
      <div className="space-y-3 p-6 sm:p-7">
        <TagPills post={post} max={3} />
        <h3 className="text-2xl font-extrabold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
          <Link href={href} className="after:absolute after:inset-0">
            {post.title || "Untitled"}
          </Link>
        </h3>
        {text && (
          <p className="line-clamp-2 text-[15px] leading-relaxed text-muted-foreground">
            {text}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <Meta post={post} minutes={readingMinutes(text)} />
          <Counts post={post} bookmarks />
        </div>
      </div>
    </article>
  );
}

/** Compact horizontal card: text on the left, thumbnail on the right. */
export function PostRowCard({ post }: { post: Post }) {
  const text = plainText(post);
  const href = `/${post.user?.username || "anonymous"}/${post.slug || ""}`;
  return (
    <article className="group relative flex gap-5 rounded-2xl border border-border/70 bg-card p-5 transition-shadow hover:shadow-md sm:p-6">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <TagPills post={post} />
        <h3 className="line-clamp-2 text-lg font-bold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary sm:text-xl">
          <Link href={href} className="after:absolute after:inset-0">
            {post.title || "Untitled"}
          </Link>
        </h3>
        {text && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {text}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
          <Meta post={post} minutes={readingMinutes(text)} />
          <Counts post={post} />
        </div>
      </div>
      <Cover
        post={post}
        className="hidden aspect-3/2 w-44 shrink-0 self-center rounded-xl border border-border/60 sm:block md:w-52"
      />
    </article>
  );
}
