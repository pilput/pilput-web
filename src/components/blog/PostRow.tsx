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

interface PostRowProps {
  post: Post;
}

/** One story in the /blog list card: text on the left, thumbnail on the right. */
const PostRow = ({ post }: PostRowProps) => {
  const username = postAuthor(post);
  const firstTag = post.tags?.[0];

  return (
    <article className="group relative flex items-center gap-4 sm:gap-6 p-4 sm:p-6 transition-colors duration-200 hover:bg-muted/40 has-[.card-link:focus-visible]:bg-muted/40">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Link
          href={`/${username}`}
          className="relative z-10 flex w-fit items-center gap-2 rounded-full text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <Avatar className="size-6">
            <AvatarImage src={getProfilePicture(post.user?.image || "")} alt="" />
            <AvatarFallback className="bg-primary/10 text-[10px] font-bold text-primary">
              {username.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <span className="truncate">
            <span className="text-foreground">{username}</span> · {postDate(post)}
          </span>
        </Link>

        <Link
          href={`/${username}/${post.slug || ""}`}
          className="card-link block outline-none after:absolute after:inset-0 after:z-0 after:content-['']"
        >
          <h3 className="text-base sm:text-xl font-extrabold leading-snug tracking-tight text-foreground group-hover:text-primary transition-colors duration-200 line-clamp-2">
            {post.title || "Untitled"}
          </h3>
        </Link>

        <p className="hidden sm:block text-sm text-muted-foreground leading-relaxed line-clamp-2">
          {postExcerpt(post, 160)}
        </p>

        <div className="flex items-center gap-2.5 pt-1">
          {firstTag && (
            <Badge
              className="relative z-10 border-primary/20 bg-primary/10 text-primary"
              render={<Link href={`/tags/${encodeURIComponent(firstTag.name)}`} />}
            >
              #{firstTag.name}
            </Badge>
          )}
          <span className="flex-1 text-xs font-medium text-muted-foreground">
            {postViews(post)}
          </span>
          <div className="relative z-10 shrink-0">
            <BookmarkButton
              postId={post.id}
              initialCount={getPostBookmarkCount(post)}
              variant="compact"
            />
          </div>
        </div>
      </div>

      <div className="relative aspect-[3/2] w-24 sm:w-44 shrink-0 overflow-hidden rounded-lg border border-border">
        {post.photo_url ? (
          <Image
            className="object-cover motion-safe:group-hover:scale-[1.03] transition-transform duration-300"
            src={getUrlImage(post.photo_url)}
            alt=""
            fill
            sizes="(max-width: 640px) 96px, 176px"
          />
        ) : (
          <PostCoverFallback post={post} className="h-full [&_span]:hidden" />
        )}
      </div>
    </article>
  );
};

export default PostRow;
