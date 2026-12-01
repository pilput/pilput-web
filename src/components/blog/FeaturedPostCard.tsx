"use client";

import Image from "next/image";
import Link from "next/link";
import { getProfilePicture, getUrlImage } from "@/utils/getImage";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import BookmarkButton from "@/components/post/BookmarkButton";
import PostCoverFallback from "@/components/post/PostCoverFallback";
import { getPostBookmarkCount, type Post } from "@/types/post";
import {
  postAuthor,
  postDate,
  postExcerpt,
  postViews,
} from "@/components/blog/post-meta";

interface FeaturedPostCardProps {
  post: Post;
}

/** Lead story on page 1 of /blog: full-width cover on top, then badge, title, excerpt and author. */
const FeaturedPostCard = ({ post }: FeaturedPostCardProps) => {
  const username = postAuthor(post);
  const firstTag = post.tags?.[0];

  return (
    <article className="group relative overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-colors duration-200 hover:border-primary/30 has-[.card-link:focus-visible]:ring-2 has-[.card-link:focus-visible]:ring-ring has-[.card-link:focus-visible]:ring-offset-2 has-[.card-link:focus-visible]:ring-offset-background">
      {post.photo_url ? (
        <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden border-b border-border">
          <Image
            className="object-cover motion-safe:group-hover:scale-[1.02] transition-transform duration-300"
            src={getUrlImage(post.photo_url)}
            alt=""
            fill
            sizes="(max-width: 1024px) 100vw, 900px"
            priority
          />
        </div>
      ) : (
        <PostCoverFallback post={post} className="aspect-[16/9] sm:aspect-[21/9] border-b border-border" />
      )}

      <div className="flex flex-col gap-3 p-6 sm:p-8">
        <div className="relative z-10 flex flex-wrap items-center gap-2">
          <Badge className="border-primary/20 bg-primary/10 text-primary">Featured</Badge>
          {firstTag && (
            <Badge
              variant="outline"
              render={<Link href={`/tags/${encodeURIComponent(firstTag.name)}`} />}
            >
              #{firstTag.name}
            </Badge>
          )}
        </div>

        <Link
          href={`/${username}/${post.slug || ""}`}
          className="card-link block outline-none after:absolute after:inset-0 after:z-0 after:content-['']"
        >
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-foreground group-hover:text-primary transition-colors duration-200">
            {post.title || "Untitled"}
          </h2>
        </Link>

        <p className="text-base text-muted-foreground leading-relaxed line-clamp-3">
          {postExcerpt(post, 200)}
        </p>

        <div className="flex items-center justify-between gap-4 pt-2">
          <Link
            href={`/${username}`}
            className="relative z-10 flex min-w-0 items-center gap-2.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <Avatar className="size-10">
              <AvatarImage src={getProfilePicture(post.user?.image || "")} alt="" />
              <AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">
                {username.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">{username}</p>
              <p className="text-xs font-medium text-muted-foreground">
                {postDate(post)} · {postViews(post)}
              </p>
            </div>
          </Link>
          <div className="relative z-10 shrink-0">
            <BookmarkButton
              postId={post.id}
              initialCount={getPostBookmarkCount(post)}
              variant="compact"
            />
          </div>
        </div>
      </div>
    </article>
  );
};

export default FeaturedPostCard;
