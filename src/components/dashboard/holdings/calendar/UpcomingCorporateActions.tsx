"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { format, addMonths } from "date-fns";
import { AlertCircle, ArrowRight, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { CorporateActionItem } from "@/types/corporate-action";
import { fetchCorporateActionsMonth as fetchMonth } from "./fetchCorporateActions";
import { CalendarClockIcon } from "@/components/icons/TimeIcons";
import { ActionListSkeleton, ActionRow } from "./ActionRow";

const MAX_ITEMS = 5;

export default function UpcomingCorporateActions() {
  const [actions, setActions] = useState<CorporateActionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setHasError(false);
      try {
        const now = new Date();
        const next = addMonths(now, 1);
        const [thisMonth, nextMonth] = await Promise.all([
          fetchMonth(now.getMonth() + 1, now.getFullYear()),
          fetchMonth(next.getMonth() + 1, next.getFullYear()),
        ]);
        if (cancelled) return;

        const today = format(now, "yyyy-MM-dd");
        setActions([...thisMonth, ...nextMonth].filter((a) => a.date >= today));
      } catch {
        if (!cancelled) {
          setActions([]);
          setHasError(true);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const upcoming = useMemo(
    () => [...actions].sort((a, b) => a.date.localeCompare(b.date)).slice(0, MAX_ITEMS),
    [actions],
  );

  return (
    <Card className="h-full gap-0 rounded-xl py-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border py-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <CalendarClockIcon className="size-4 text-chart-5" />
            Upcoming corporate actions
          </CardTitle>
          <CardDescription className="text-sm">Dividend, RUPS &amp; right issue events on IDX</CardDescription>
        </div>
        <Link
          href="/dashboard/holdings/calendar"
          className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 text-sm font-medium text-primary transition-colors duration-150 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Calendar
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </CardHeader>
      <CardContent className="px-2 py-2 sm:px-3">
        {isLoading ? (
          <ActionListSkeleton />
        ) : hasError ? (
          <div role="alert" className="flex flex-col items-center gap-2 px-4 py-6 text-center">
            <AlertCircle className="size-5 text-destructive" aria-hidden />
            <p className="text-sm text-foreground">Couldn&apos;t load upcoming events.</p>
            <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshCw className="size-3.5" aria-hidden />
              Retry
            </Button>
          </div>
        ) : upcoming.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            No upcoming corporate actions in the next two months.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {upcoming.map((action, idx) => (
              <ActionRow key={`${action.symbol}-${action.type}-${action.date}-${idx}`} action={action} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
