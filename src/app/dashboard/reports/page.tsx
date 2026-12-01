"use client";

import { useReportsData } from "@/app/dashboard/reports/hooks/useReportsData";
import { DateRangeFilter } from "@/app/dashboard/reports/components/DateRangeFilter";
import { OverviewStatsGrid } from "@/app/dashboard/reports/components/OverviewStatsGrid";
import { EngagementSection } from "@/app/dashboard/reports/components/EngagementSection";
import { TopUsersSection } from "@/app/dashboard/reports/components/TopUsersSection";
import { TopPostsSection } from "@/app/dashboard/reports/components/TopPostsSection";

export default function ReportsPage() {
  const {
    startDate,
    endDate,
    tagId,
    tags,
    overview,
    engagement,
    userReport,
    postReport,
    isLoadingOverview,
    isLoadingEngagement,
    isLoadingUsers,
    isLoadingPosts,
    setStartDate,
    setEndDate,
    setTagId,
    resetDateRange,
  } = useReportsData();

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Reports</h1>
          <p className="text-sm text-muted-foreground">
            Platform-wide statistics on users, content, and engagement.
          </p>
        </div>
        <DateRangeFilter
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={setStartDate}
          onEndDateChange={setEndDate}
          onReset={resetDateRange}
        />
      </header>

      <OverviewStatsGrid overview={overview} isLoading={isLoadingOverview} />

      <EngagementSection engagement={engagement} isLoading={isLoadingEngagement} />

      <TopUsersSection userReport={userReport} isLoading={isLoadingUsers} />

      <TopPostsSection
        postReport={postReport}
        tags={tags}
        tagId={tagId}
        isLoading={isLoadingPosts}
        onTagIdChange={setTagId}
      />
    </div>
  );
}
