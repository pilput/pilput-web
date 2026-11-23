"use client";

import { useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { ExternalLink, Link as LinkIcon } from "lucide-react";
import PostsUser from "@/components/writer/posts";
import { CalendarIcon } from "@/components/icons/TimeIcons";
import type { Post } from "@/types/post";

interface WriterProfileClientProps {
  username: string;
  displayName: string;
  bio?: string | null;
  website?: string | null;
  websiteLabel?: string | null;
  joinedDate: string;
}

/** Most-used tags across the posts shown on the current page. */
function getTopTags(posts: Post[], limit = 8): string[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.tags ?? []) {
      counts.set(tag.name, (counts.get(tag.name) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name]) => name);
}

export default function WriterProfileClient({
  username,
  displayName,
  bio,
  website,
  websiteLabel,
  joinedDate,
}: WriterProfileClientProps) {
  const [loadedPosts, setLoadedPosts] = useState<Post[]>([]);
  const topTags = useMemo(() => getTopTags(loadedPosts), [loadedPosts]);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10 lg:px-8">
      <section aria-label={`Posts by ${displayName}`}>
        <Suspense fallback={null}>
          <PostsUser
            key={username}
            username={username}
            onPostsLoaded={setLoadedPosts}
          />
        </Suspense>
      </section>

      <aside className="order-first space-y-6 lg:sticky lg:top-24 lg:order-none lg:self-start">
        <div className="rounded-2xl border border-border/70 bg-card p-6">
          <h2 className="text-base font-bold text-foreground">About</h2>
          {bio ? (
            <p className="mt-3 text-sm leading-relaxed text-foreground/80">
              {bio}
            </p>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              @{username} has not added a bio yet.
            </p>
          )}
          <ul className="mt-5 space-y-3 text-sm">
            {website && websiteLabel && (
              <li>
                <a
                  href={website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-2 font-medium text-primary hover:underline"
                >
                  <LinkIcon className="size-4 shrink-0" aria-hidden />
                  <span className="truncate">{websiteLabel}</span>
                  <ExternalLink className="size-3 shrink-0" aria-hidden />
                </a>
              </li>
            )}
            <li className="flex items-center gap-2 text-muted-foreground">
              <CalendarIcon className="size-4 shrink-0" aria-hidden />
              Joined {joinedDate}
            </li>
          </ul>
        </div>

        {topTags.length > 0 && (
          <div className="rounded-2xl border border-border/70 bg-card p-6">
            <h2 className="text-base font-bold text-foreground">
              Writes about
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {topTags.map((tag) => (
                <Link
                  key={tag}
                  href={`/tags/${tag}`}
                  className="rounded-full border border-border/70 bg-muted/60 px-3 py-1 text-xs font-semibold text-foreground transition-colors hover:border-primary/30 hover:bg-primary/10 hover:text-primary"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
