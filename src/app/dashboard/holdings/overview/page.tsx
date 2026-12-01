"use client";

import Link from "next/link";

import { useState, useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarRange, Eye, EyeOff, Wallet } from "lucide-react";
import { useHoldingsStore } from "@/stores/holdingsStore";
import MonthlyHoldingsChart from "@/components/dashboard/holdings/MonthlyHoldingsChart";
import HoldingFilter from "@/components/dashboard/holdings/HoldingFilter";
import UpcomingCorporateActions from "@/components/dashboard/holdings/calendar/UpcomingCorporateActions";
import MyHoldingsCorporateActions from "@/components/dashboard/holdings/calendar/MyHoldingsCorporateActions";
import { usePortfolioStatistics } from "@/app/dashboard/holdings/overview/hooks/usePortfolioStatistics";
import {
  previousMonthOf,
  useMonthComparison,
} from "@/app/dashboard/holdings/overview/hooks/useMonthComparison";
import { OverviewHero } from "@/app/dashboard/holdings/overview/components/OverviewHero";
import {
  AllocationCard,
  CurrencyBreakdown,
} from "@/app/dashboard/holdings/overview/components/AllocationSection";
import { BreakdownTable } from "@/app/dashboard/holdings/overview/components/BreakdownTable";
import { PerformanceSection } from "@/app/dashboard/holdings/overview/components/PerformanceSection";
import { useLocalStorageValue } from "@/hooks/useLocalStorageValue";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function monthName(month: number, short = false) {
  const name = MONTH_NAMES[month - 1] ?? String(month);
  return short ? name.slice(0, 3) : name;
}

function SectionHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </h2>
  );
}

export default function HoldingOverviewPage() {
  const {
    holdings,
    summary,
    isLoading,
    selectedMonth,
    selectedYear,
    fetchHoldings,
    fetchHoldingTypes,
  } = useHoldingsStore();

  // Draft values for the month picker; the page reflects the *applied* month from the store.
  const [filterMonth, setFilterMonth] = useState(() => String(selectedMonth));
  const [filterYear, setFilterYear] = useState(() => String(selectedYear));
  // Shared with the holdings page; read via useSyncExternalStore so SSR and hydration agree.
  const [hideValuesRaw, setHideValuesRaw] = useLocalStorageValue("hideHoldingValues", "false");
  const hideValues = hideValuesRaw === "true";

  const statistics = usePortfolioStatistics(holdings, summary);
  const comparison = useMonthComparison(selectedMonth, selectedYear);

  useEffect(() => {
    fetchHoldings();
    fetchHoldingTypes();
  }, [fetchHoldings, fetchHoldingTypes]);

  async function handleFilter(monthOverride?: number, yearOverride?: number) {
    const month = monthOverride ?? parseInt(filterMonth, 10);
    const year = yearOverride ?? parseInt(filterYear, 10);
    await fetchHoldings({ month, year });
  }

  const monthLabel = `${monthName(selectedMonth)} ${selectedYear}`;
  const previous = previousMonthOf(selectedMonth, selectedYear);
  const previousLabel = monthName(previous.month, true);

  const showSkeleton = isLoading && holdings.length === 0;
  const isEmpty = !isLoading && holdings.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Page header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">Portfolio overview</h1>
          <p className="text-sm text-muted-foreground">
            How your holdings stand in <span className="font-medium text-foreground">{monthLabel}</span> and what
            changed since {monthName(previous.month)}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            className="h-10 cursor-pointer"
            onClick={() => setHideValuesRaw(String(!hideValues))}
            aria-pressed={hideValues}
          >
            {hideValues ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            {hideValues ? "Show values" : "Hide values"}
          </Button>
          <Button
            variant="outline"
            className="h-10 cursor-pointer"
            nativeButton={false}
            render={
              <Link href="/dashboard/holdings/calendar">
                <CalendarRange className="size-4" aria-hidden />
                <span className="hidden sm:inline">Corporate actions</span>
                <span className="sr-only sm:hidden">Corporate actions</span>
              </Link>
            }
          />
          <Button
            className="h-10 cursor-pointer"
            nativeButton={false}
            render={
              <Link href="/dashboard/holdings">
                <Wallet className="size-4" aria-hidden />
                Holdings
              </Link>
            }
          />
        </div>
      </header>

      <div className="rounded-xl border border-border bg-card px-3 py-2.5 shadow-xs sm:px-4">
        <HoldingFilter
          month={filterMonth}
          year={filterYear}
          onMonthChange={setFilterMonth}
          onYearChange={setFilterYear}
          onFilter={handleFilter}
        />
      </div>

      {showSkeleton ? (
        <div className="flex flex-col gap-6" aria-busy aria-label="Loading portfolio">
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[132px] rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
            <Skeleton className="h-[440px] rounded-xl lg:col-span-2" />
            <Skeleton className="h-[440px] rounded-xl" />
          </div>
        </div>
      ) : isEmpty || !statistics ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-muted">
            <Wallet className="size-5 text-muted-foreground" aria-hidden />
          </span>
          <p className="text-sm font-medium text-foreground">No holdings for {monthLabel}</p>
          <p className="max-w-sm text-xs text-muted-foreground">
            Pick another month above, or add holdings to start tracking your portfolio.
          </p>
          <Button
            size="sm"
            className="mt-2 cursor-pointer"
            nativeButton={false}
            render={<Link href="/dashboard/holdings">Go to holdings</Link>}
          />
        </div>
      ) : (
        <>
          {/* 1. Headline numbers, each with its change since last month */}
          <OverviewHero
            statistics={statistics}
            hideValues={hideValues}
            comparison={comparison.isLoading ? undefined : (comparison.data?.summary ?? null)}
            previousLabel={previousLabel}
          />

          {/* 2. Trend over time + current split */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
            <div className="min-w-0 lg:col-span-2">
              <MonthlyHoldingsChart hideValues={hideValues} />
            </div>
            <div className="min-w-0">
              <AllocationCard statistics={statistics} holdings={holdings} hideValues={hideValues} />
            </div>
          </div>

          {statistics.currencyCount > 1 && <CurrencyBreakdown statistics={statistics} hideValues={hideValues} />}

          {/* 3. Where the value sits and how it moved */}
          <BreakdownTable
            statistics={statistics}
            comparison={comparison.data}
            comparisonLoading={comparison.isLoading}
            comparisonError={comparison.error}
            onRetry={comparison.retry}
            previousLabel={previousLabel}
            hideValues={hideValues}
          />

          {/* 4. Individual holdings worth a look */}
          <PerformanceSection statistics={statistics} hideValues={hideValues} />
        </>
      )}

      {/* 5. Upcoming events (independent of the selected month) */}
      <section aria-labelledby="corporate-actions-heading" className="flex flex-col gap-3">
        <SectionHeading id="corporate-actions-heading">Corporate actions</SectionHeading>
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <MyHoldingsCorporateActions holdings={holdings} />
          <UpcomingCorporateActions />
        </div>
      </section>
    </div>
  );
}
