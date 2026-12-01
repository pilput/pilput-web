import {
  Activity,
  Eye,
  FileText,
  Heart,
  MessageCircle,
  Users,
} from "lucide-react";
import type { OverviewStats } from "@/types/report";
import { StatCard } from "@/components/dashboard/StatCard";

interface OverviewStatsGridProps {
  overview: OverviewStats | null;
  isLoading: boolean;
}

const fmt = (n: number | undefined) => (n ?? 0).toLocaleString();

export function OverviewStatsGrid({ overview, isLoading }: OverviewStatsGridProps) {
  return (
    <section aria-labelledby="reports-overview-heading" className="space-y-3">
      <h2 id="reports-overview-heading" className="text-sm font-semibold text-muted-foreground">
        Platform totals
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4">
        <StatCard
          title="Total users"
          value={fmt(overview?.totalUsers)}
          helper={`${fmt(overview?.newUsersToday)} new today`}
          icon={Users}
          iconClassName="bg-primary/10 text-primary"
          isLoading={isLoading}
        />
        <StatCard
          title="Total posts"
          value={fmt(overview?.totalPosts)}
          helper={`${fmt(overview?.newPostsToday)} new today`}
          icon={FileText}
          iconClassName="bg-chart-5/10 text-chart-5"
          isLoading={isLoading}
        />
        <StatCard
          title="Total views"
          value={fmt(overview?.totalViews)}
          icon={Eye}
          iconClassName="bg-chart-2/10 text-chart-2"
          isLoading={isLoading}
        />
        <StatCard
          title="Active users"
          value={fmt(overview?.activeUsersThisWeek)}
          helper="This week"
          icon={Activity}
          iconClassName="bg-chart-3/10 text-chart-3"
          isLoading={isLoading}
        />
        <StatCard
          title="Total likes"
          value={fmt(overview?.totalLikes)}
          icon={Heart}
          iconClassName="bg-rose-500/10 text-rose-600 dark:text-rose-400"
          isLoading={isLoading}
        />
        <StatCard
          title="Total comments"
          value={fmt(overview?.totalComments)}
          icon={MessageCircle}
          iconClassName="bg-chart-4/10 text-chart-4"
          isLoading={isLoading}
        />
      </div>
    </section>
  );
}
