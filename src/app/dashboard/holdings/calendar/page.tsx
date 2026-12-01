"use client";

import Link from "next/link";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { format } from "date-fns";
import { Coins, Database, TicketPercent, TrendingUp, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CalendarMonthNav from "@/components/dashboard/holdings/calendar/CalendarMonthNav";
import CorporateActionCalendarGrid from "@/components/dashboard/holdings/calendar/CorporateActionCalendarGrid";
import CorporateActionDayPanel from "@/components/dashboard/holdings/calendar/CorporateActionDayPanel";
import { useCorporateActionsStore } from "@/stores/corporateActionsStore";
import { cn } from "cn";
import type { CorporateActionItem, CorporateActionType } from "@/types/corporate-action";

type TypeFilter = "all" | CorporateActionType;

const MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const noopSubscribe = () => () => {};

/** Today's "yyyy-MM-dd" in the viewer's timezone; null on the server and during hydration. */
function useTodayKey() {
  return useSyncExternalStore(
    noopSubscribe,
    () => format(new Date(), "yyyy-MM-dd"),
    () => null,
  );
}

export default function CorporateActionsCalendarPage() {
  const { actions, isLoading, cached, fetchCalendar } = useCorporateActionsStore();

  const todayKey = useTodayKey();
  const [period, setPeriod] = useState<{ month: number; year: number } | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  // undefined = "not chosen yet", which defaults to today once the client clock is known.
  const [pickedDate, setPickedDate] = useState<string | null | undefined>(undefined);

  const todayMonth = todayKey ? Number(todayKey.slice(5, 7)) : null;
  const todayYear = todayKey ? Number(todayKey.slice(0, 4)) : null;
  const appliedMonth = period?.month ?? todayMonth;
  const appliedYear = period?.year ?? todayYear;
  const selectedDate = pickedDate === undefined ? todayKey : pickedDate;

  useEffect(() => {
    if (appliedMonth == null || appliedYear == null) return;
    fetchCalendar({ month: appliedMonth, year: appliedYear });
  }, [appliedMonth, appliedYear, fetchCalendar]);

  function applyPeriod(m: number, y: number) {
    setPeriod({ month: m, year: y });
    const isTodayMonth = todayMonth === m && todayYear === y;
    setPickedDate(isTodayMonth ? todayKey : format(new Date(y, m - 1, 1), "yyyy-MM-dd"));
  }

  function handlePrevMonth() {
    if (appliedMonth == null || appliedYear == null) return;
    applyPeriod(appliedMonth === 1 ? 12 : appliedMonth - 1, appliedMonth === 1 ? appliedYear - 1 : appliedYear);
  }

  function handleNextMonth() {
    if (appliedMonth == null || appliedYear == null) return;
    applyPeriod(appliedMonth === 12 ? 1 : appliedMonth + 1, appliedMonth === 12 ? appliedYear + 1 : appliedYear);
  }

  function handleToday() {
    if (todayMonth == null || todayYear == null) return;
    applyPeriod(todayMonth, todayYear);
  }

  const isCurrentMonth = appliedMonth === todayMonth && appliedYear === todayYear;

  const filteredActions = useMemo<CorporateActionItem[]>(
    () => (typeFilter === "all" ? actions : actions.filter((a) => a.type === typeFilter)),
    [actions, typeFilter]
  );

  const actionsByDate = useMemo(() => {
    const map: Record<string, CorporateActionItem[]> = {};
    for (const action of filteredActions) {
      (map[action.date] ??= []).push(action);
    }
    return map;
  }, [filteredActions]);

  const selectedActions = selectedDate ? actionsByDate[selectedDate] ?? [] : [];

  const stats = useMemo(() => {
    const dividendCount = filteredActions.filter((a) => a.type === "dividend").length;
    const rupsCount = filteredActions.filter((a) => a.type === "rups").length;
    const rightIssueCount = filteredActions.filter((a) => a.type === "right_issue").length;
    return { dividendCount, rupsCount, rightIssueCount };
  }, [filteredActions]);

  const monthLabel =
    appliedMonth == null || appliedYear == null
      ? ""
      : appliedMonth >= 1 && appliedMonth <= 12
        ? `${MONTH_LABELS[appliedMonth - 1]} ${appliedYear}`
        : `${appliedMonth}/${appliedYear}`;

  const ready = appliedMonth != null && appliedYear != null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Page header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Corporate actions
          </h1>
          <p className="text-sm text-muted-foreground">
            Dividend ex-dates, RUPS meetings and right issues for stocks on the IDX exchange.
          </p>
        </div>
        <Button
          variant="outline"
          className="h-10 cursor-pointer self-start sm:self-auto"
          nativeButton={false}
          render={
            <Link href="/dashboard/holdings/overview">
              <TrendingUp className="size-4" aria-hidden />
              Portfolio overview
            </Link>
          }
        />
      </header>

      {/* Toolbar: month nav + type filter + counts */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-xs sm:p-4">
        {ready ? (
          <CalendarMonthNav
            label={monthLabel}
            isCurrentMonth={isCurrentMonth}
            onPrev={handlePrevMonth}
            onNext={handleNextMonth}
            onToday={handleToday}
          />
        ) : (
          <Skeleton className="h-10 w-full" />
        )}

        <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={typeFilter} onValueChange={(v) => setTypeFilter(v as TypeFilter)}>
            <TabsList aria-label="Filter by event type">
              <TabsTrigger value="all" className="cursor-pointer">All</TabsTrigger>
              <TabsTrigger value="dividend" className="cursor-pointer">Dividends</TabsTrigger>
              <TabsTrigger value="rups" className="cursor-pointer">RUPS</TabsTrigger>
              <TabsTrigger value="right_issue" className="cursor-pointer">Right issues</TabsTrigger>
            </TabsList>
          </Tabs>

          <ul className="flex flex-wrap gap-2 text-xs font-medium" aria-label="Events this month">
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1">
              <Coins className="size-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden />
              <span className="tabular-nums">{stats.dividendCount}</span> dividend{stats.dividendCount === 1 ? "" : "s"}
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1">
              <Users className="size-3.5 text-violet-700 dark:text-violet-400" aria-hidden />
              <span className="tabular-nums">{stats.rupsCount}</span> RUPS
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1">
              <TicketPercent className="size-3.5 text-amber-700 dark:text-amber-400" aria-hidden />
              <span className="tabular-nums">{stats.rightIssueCount}</span> right issue{stats.rightIssueCount === 1 ? "" : "s"}
            </li>
            {cached && (
              <li
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-muted-foreground"
                title="Served from cache"
              >
                <Database className="size-3.5" aria-hidden />
                Cached
              </li>
            )}
          </ul>
        </div>
      </div>

      {/* Calendar + day panel */}
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="relative min-w-0 lg:col-span-2" aria-busy={isLoading || !ready}>
          {!ready ? (
            <Skeleton className="h-[440px] w-full rounded-xl sm:h-[580px]" />
          ) : (
            <>
              <div className={cn("motion-safe:transition-opacity motion-safe:duration-200", isLoading && "pointer-events-none opacity-60")}>
                <CorporateActionCalendarGrid
                  month={appliedMonth}
                  year={appliedYear}
                  actionsByDate={actionsByDate}
                  selectedDate={selectedDate}
                  onSelectDate={setPickedDate}
                  today={todayKey ?? undefined}
                />
              </div>
              {isLoading && (
                <div
                  className="absolute inset-0 z-10 flex items-center justify-center"
                  role="status"
                >
                  <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
                    <span className="size-4 rounded-full border-2 border-muted-foreground/30 border-t-primary motion-safe:animate-spin" aria-hidden />
                    Loading events…
                  </span>
                </div>
              )}
            </>
          )}
        </div>
        <CorporateActionDayPanel date={selectedDate} actions={selectedActions} />
      </div>
    </div>
  );
}
