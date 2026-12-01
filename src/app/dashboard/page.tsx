"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

import { useCallback, useEffect, useState, useSyncExternalStore, type ComponentType } from "react";
import { format, subDays } from "date-fns";
import { authStore } from "@/stores/userStore";
import { postsStore } from "@/stores/posts-store";
import { MotionConfig, motion } from "framer-motion";
import {
  AlertCircle,
  Eye,
  FileText,
  Heart,
  PenSquare,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { RANGE_DAYS, type ViewsRange } from "@/components/dashboard/views-range";
import { apiClient } from "@/utils/fetch";
import { getToken } from "@/utils/Auth";
import type { PostAnalyticsData } from "@/types/post";

// Fallbacks match the loaded card heights so the layout doesn't jump.
const PostViewsChart = dynamic(() => import("@/components/dashboard/PostViewsChart"), {
  ssr: false,
  loading: () => (<Skeleton className="h-[420px] w-full rounded-xl" />),
});
const TopPostsWidget = dynamic(() => import("@/components/dashboard/TopPostsWidget"), {
  ssr: false,
  loading: () => (<Skeleton className="h-[420px] w-full rounded-xl" />),
});
const LikeChart = dynamic(() => import("@/components/dashboard/LikeChart"), {
  ssr: false,
  loading: () => (<Skeleton className="h-[420px] w-full rounded-xl" />),
});

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: "easeOut" as const },
  },
};

const numberFormat = new Intl.NumberFormat("en-US");
const compactFormat = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function formatMetric(value: number) {
  return value >= 100_000 ? compactFormat.format(value) : numberFormat.format(value);
}

function formatChange(current: number, previous: number | null, days: number) {
  if (previous === null) return `Last ${days} days`;
  if (previous === 0) return current > 0 ? `New views vs previous ${days} days` : `Last ${days} days`;
  const pct = ((current - previous) / previous) * 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}% vs previous ${days} days`;
}

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

const noopSubscribe = () => () => {};

type Kpi = {
  title: string;
  value: string;
  exact: string;
  helper: string;
  icon: ComponentType<{ className?: string }>;
  tone: string;
};

export default function Page() {
  const user = authStore((state) => state.data);
  const fetchAnalytics = postsStore((state) => state.fetchAnalytics);
  const analytics = postsStore((state) => state.analytics);
  const analyticsLoading = postsStore((state) => state.analyticsLoading);
  const analyticsError = postsStore((state) => state.error);

  // The range only drives the trend data — summary and top posts are all-time on the API.
  const [range, setRange] = useState<ViewsRange>("30d");
  // Greeting depends on the viewer's clock: neutral text on the server, local time in the browser.
  const salutation = useSyncExternalStore(
    noopSubscribe,
    () => greeting(new Date()),
    () => "Welcome back",
  );

  const loadAnalytics = useCallback(() => {
    const now = new Date();
    void fetchAnalytics(
      format(subDays(now, RANGE_DAYS[range]), "yyyy-MM-dd"),
      format(now, "yyyy-MM-dd"),
    );
  }, [range, fetchAnalytics]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  // Views in the window of the same length right before the selected range, for the KPI delta.
  const [previousViews, setPreviousViews] = useState<{ range: ViewsRange; views: number } | null>(null);
  useEffect(() => {
    let ignore = false;
    const days = RANGE_DAYS[range];
    const end = subDays(new Date(), days + 1);
    apiClient
      .get<{ data?: PostAnalyticsData }>("/api/posts/me/analytics", {
        params: {
          start_date: format(subDays(end, days), "yyyy-MM-dd"),
          end_date: format(end, "yyyy-MM-dd"),
        },
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      .then(({ data }) => {
        if (ignore || !data?.data) return;
        setPreviousViews({ range, views: data.data.view_trend.reduce((sum, d) => sum + d.views, 0) });
      })
      .catch(() => {
        // Optional comparison; the card falls back to "Last N days".
      });
    return () => {
      ignore = true;
    };
  }, [range]);

  const summary = analytics?.summary;
  const totalViews = summary?.total_views ?? 0;
  const totalLikes = summary?.total_likes ?? 0;
  const publishedPosts = summary?.published_posts ?? 0;
  const totalPosts = summary?.total_posts ?? 0;
  const drafts = Math.max(totalPosts - publishedPosts, 0);
  const periodViews = (analytics?.view_trend ?? []).reduce((sum, d) => sum + d.views, 0);
  const likeRate = totalViews > 0 ? (totalLikes / totalViews) * 100 : 0;

  const kpis: Kpi[] = [
    {
      title: "Views",
      value: formatMetric(periodViews),
      exact: numberFormat.format(periodViews),
      helper: formatChange(
        periodViews,
        previousViews?.range === range ? previousViews.views : null,
        RANGE_DAYS[range],
      ),
      icon: TrendingUp,
      tone: "text-primary bg-primary/10",
    },
    {
      title: "Total views",
      value: formatMetric(totalViews),
      exact: numberFormat.format(totalViews),
      helper: `All time · +${numberFormat.format(periodViews)} in ${RANGE_DAYS[range]} days`,
      icon: Eye,
      tone: "text-chart-5 bg-chart-5/10",
    },
    {
      title: "Total likes",
      value: formatMetric(totalLikes),
      exact: numberFormat.format(totalLikes),
      helper: `${likeRate.toFixed(1)}% of views`,
      icon: Heart,
      tone: "text-rose-600 bg-rose-500/10 dark:text-rose-400",
    },
    {
      title: "Published posts",
      value: numberFormat.format(publishedPosts),
      exact: numberFormat.format(publishedPosts),
      helper: `${numberFormat.format(drafts)} ${drafts === 1 ? "draft" : "drafts"}`,
      icon: FileText,
      tone: "text-chart-4 bg-chart-4/10",
    },
  ];

  const showSkeleton = analyticsLoading && !analytics;
  const displayName = user.first_name || user.username || "there";

  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        {/* Page header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
              Overview
            </h1>
            <p className="text-sm text-muted-foreground">
              {salutation}, <span className="font-medium text-foreground">{displayName}</span>.
              Here&apos;s how your writing is performing.
            </p>
          </div>
          <Button
            nativeButton={false}
            className="h-10 cursor-pointer self-start sm:self-auto"
            render={
              <Link href="/dashboard/posts/create">
                <PenSquare className="size-4" aria-hidden />
                New post
              </Link>
            }
          />
        </header>

        {analyticsError && !analyticsLoading && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              <p className="text-foreground">
                We couldn&apos;t load your analytics. Check your connection and try again.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer self-start sm:self-auto"
              onClick={loadAnalytics}
            >
              <RefreshCw className="size-3.5" aria-hidden />
              Retry
            </Button>
          </div>
        )}

        {/* KPI row */}
        <section aria-labelledby="kpi-heading">
          <h2 id="kpi-heading" className="sr-only">
            Key metrics
          </h2>
          <motion.ul
            className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <motion.li
                  key={kpi.title}
                  variants={cardVariants}
                  className="flex min-h-[124px] flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground sm:text-sm">
                      {kpi.title}
                    </span>
                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${kpi.tone}`}>
                      <Icon className="size-4" aria-hidden />
                    </span>
                  </div>
                  <div className="space-y-1">
                    {showSkeleton ? (
                      <Skeleton className="h-8 w-20" />
                    ) : (
                      <p
                        className="text-2xl font-bold leading-8 tracking-tight tabular-nums text-foreground sm:text-[1.75rem]"
                        title={kpi.exact}
                      >
                        {kpi.value}
                      </p>
                    )}
                    <p className="truncate text-xs text-muted-foreground">{kpi.helper}</p>
                  </div>
                </motion.li>
              );
            })}
          </motion.ul>
        </section>

        {/* Views trend */}
        <PostViewsChart range={range} onRangeChange={setRange} />

        {/* Secondary row */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <TopPostsWidget />
          </div>
          <div className="min-w-0">
            <LikeChart />
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
