import Navbar from "@/components/header/Navbar";
import { PostRowPulse } from "@/components/blog/BlogPosts";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function BlogLoading() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Header skeleton */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 md:pt-16">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <Skeleton className="h-3 w-28 rounded" />
            <Skeleton className="h-10 w-64 md:w-80 rounded-lg" />
            <Skeleton className="h-4 w-96 max-w-full rounded" />
          </div>
          <Skeleton className="h-11 w-full md:w-90 rounded-full" />
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-16 rounded-full" />
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-16">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0 space-y-6">
            <Skeleton className="aspect-[16/9] sm:aspect-[21/9] w-full rounded-xl" />
            <Card className="gap-0 py-0">
              <div className="px-4 sm:px-6 pt-5 pb-4">
                <Skeleton className="h-5 w-32 rounded" />
              </div>
              <div className="divide-y divide-border border-t border-border">
                {Array.from({ length: 4 }).map((_, i) => (
                  <PostRowPulse key={i} />
                ))}
              </div>
            </Card>
          </div>

          <div className="lg:w-80 w-full shrink-0 space-y-6">
            {[5, 0].map((rows, i) => (
              <Card key={i}>
                <CardContent className="space-y-4">
                  <Skeleton className="h-5 w-36 rounded" />
                  {rows > 0 ? (
                    Array.from({ length: rows }).map((_, j) => (
                      <div key={j} className="flex items-center gap-3">
                        <Skeleton className="size-7 rounded-full" />
                        <div className="flex flex-1 flex-col gap-1.5">
                          <Skeleton className="h-3.5 w-3/4" />
                          <Skeleton className="h-3 w-1/3" />
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {Array.from({ length: 6 }).map((_, j) => (
                        <Skeleton key={j} className="h-8 w-16 rounded-full" />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
