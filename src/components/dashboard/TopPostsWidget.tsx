"use client";

import { Trophy, Eye, Heart, ExternalLink, PenSquare } from "lucide-react"
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { postsStore } from "@/stores/posts-store"
import { authStore } from "@/stores/userStore"

const numberFormat = new Intl.NumberFormat("en-US")

export default function TopPostsWidget() {
  const analytics = postsStore((state) => state.analytics)
  const analyticsLoading = postsStore((state) => state.analyticsLoading)
  const username = authStore((state) => state.data.username)

  const topPosts = analytics?.top_posts ?? []
  const maxViews = Math.max(1, ...topPosts.map((p) => p.view_count))
  const showSkeleton = analyticsLoading && !analytics

  return (
    <Card className="h-full min-h-[420px] gap-0 rounded-xl py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border py-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Trophy className="size-4 text-chart-4" aria-hidden />
            Top posts
          </CardTitle>
          <CardDescription className="text-sm">All-time views across your articles</CardDescription>
        </div>
        <Link
          href="/dashboard/posts"
          className="shrink-0 rounded-md px-2 py-1.5 text-sm font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          View all
        </Link>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col px-2 py-2 sm:px-3">
        {showSkeleton ? (
          <ul className="divide-y divide-border" aria-busy>
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="flex items-center gap-3 px-2 py-3">
                <Skeleton className="size-7 rounded-md" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/5" />
                  <Skeleton className="h-1.5 w-full" />
                </div>
                <Skeleton className="h-4 w-16" />
              </li>
            ))}
          </ul>
        ) : topPosts.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-10 text-center">
            <span className="grid size-10 place-items-center rounded-full bg-muted">
              <PenSquare className="size-5 text-muted-foreground" aria-hidden />
            </span>
            <p className="text-sm font-medium text-foreground">No posts yet</p>
            <p className="max-w-xs text-xs text-muted-foreground">
              Publish your first article to see which posts readers love most.
            </p>
            <Button
              size="sm"
              nativeButton={false}
              className="mt-2 cursor-pointer"
              render={<Link href="/dashboard/posts/create">Write a post</Link>}
            />
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {topPosts.map((post, index) => {
              const percent = Math.max((post.view_count / maxViews) * 100, 2)
              return (
                <li key={post.id}>
                  <Link
                    href={`/${username}/${post.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex cursor-pointer items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span
                      className={
                        "grid size-7 shrink-0 place-items-center rounded-md text-xs font-semibold tabular-nums " +
                        (index === 0 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")
                      }
                      aria-hidden
                    >
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-medium text-foreground group-hover:text-primary">
                          {post.title}
                        </span>
                        <ExternalLink
                          className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                          aria-hidden
                        />
                        <span className="sr-only">(opens in a new tab)</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
                        <div
                          className="h-full rounded-full bg-chart-1 motion-safe:transition-[width] motion-safe:duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    <dl className="flex shrink-0 items-center gap-3 text-xs tabular-nums text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <dt>
                          <Eye className="size-3.5" aria-hidden />
                          <span className="sr-only">Views</span>
                        </dt>
                        <dd className="font-medium text-foreground">{numberFormat.format(post.view_count)}</dd>
                      </div>
                      <div className="hidden items-center gap-1 sm:flex">
                        <dt>
                          <Heart className="size-3.5" aria-hidden />
                          <span className="sr-only">Likes</span>
                        </dt>
                        <dd>{numberFormat.format(post.like_count)}</dd>
                      </div>
                    </dl>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
