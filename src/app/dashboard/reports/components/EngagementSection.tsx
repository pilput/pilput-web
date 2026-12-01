import { Eye, Heart, MessageCircle, Minus, ThumbsUp, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { EngagementMetrics } from "@/types/report";
import { StatCard } from "@/components/dashboard/StatCard";

interface EngagementSectionProps {
  engagement: EngagementMetrics | null;
  isLoading: boolean;
}

export function EngagementSection({ engagement, isLoading }: EngagementSectionProps) {
  const changePercent = engagement?.periodComparison.changePercent ?? 0;
  const direction = changePercent > 0 ? "up" : changePercent < 0 ? "down" : "flat";
  const TrendIcon = direction === "up" ? TrendingUp : direction === "down" ? TrendingDown : Minus;
  const trendClass =
    direction === "up"
      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
      : direction === "down"
        ? "bg-destructive/10 text-destructive"
        : "bg-muted text-muted-foreground";
  const trendLabel =
    direction === "up" ? "Up" : direction === "down" ? "Down" : "No change";

  return (
    <Card className="gap-0 rounded-xl py-0">
      <CardHeader className="border-b border-border py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <ThumbsUp className="size-4 text-primary" aria-hidden />
          Engagement
        </CardTitle>
        <CardDescription className="text-sm">
          Likes and comments in the selected range, compared with the previous period of equal length.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <StatCard
            title="Total engagements"
            value={(engagement?.totalEngagements ?? 0).toLocaleString()}
            icon={ThumbsUp}
            iconClassName="bg-primary/10 text-primary"
            isLoading={isLoading}
          />
          <StatCard
            title="Avg likes / post"
            value={(engagement?.avgLikesPerPost ?? 0).toLocaleString()}
            icon={Heart}
            iconClassName="bg-rose-500/10 text-rose-600 dark:text-rose-400"
            isLoading={isLoading}
          />
          <StatCard
            title="Avg comments / post"
            value={(engagement?.avgCommentsPerPost ?? 0).toLocaleString()}
            icon={MessageCircle}
            iconClassName="bg-chart-4/10 text-chart-4"
            isLoading={isLoading}
          />
          <StatCard
            title="Avg views / post"
            value={(engagement?.avgViewsPerPost ?? 0).toLocaleString()}
            icon={Eye}
            iconClassName="bg-chart-2/10 text-chart-2"
            isLoading={isLoading}
          />
        </div>

        {isLoading ? (
          <Skeleton className="h-[52px] w-full rounded-lg" />
        ) : (
          engagement && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
              <p className="text-muted-foreground">
                Likes this period{" "}
                <span className="font-semibold tabular-nums text-foreground">
                  {engagement.periodComparison.current.toLocaleString()}
                </span>{" "}
                vs previous{" "}
                <span className="font-semibold tabular-nums text-foreground">
                  {engagement.periodComparison.previous.toLocaleString()}
                </span>
              </p>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold tabular-nums ${trendClass}`}
              >
                <TrendIcon className="size-3.5" aria-hidden />
                {trendLabel} {changePercent > 0 ? "+" : ""}
                {changePercent.toFixed(1)}%
              </span>
            </div>
          )
        )}
      </CardContent>
    </Card>
  );
}
