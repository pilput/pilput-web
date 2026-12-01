"use client";

import { useState } from "react";
import { AlertCircle, ArrowDownRight, ArrowUpRight, Minus, RefreshCw, Rows3 } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { chartColor } from "@/lib/chart-theme";
import type { ComparisonItem, ComparisonSummary } from "@/types/holding-comparison";
import type { PortfolioStatistics } from "../hooks/usePortfolioStatistics";
import { MASK, gainTone, signPrefix, signedPercent } from "./value-format";

type GroupBy = "type" | "platform";

type Row = {
  name: string;
  value: number;
  share: number;
  profitLoss: number | null;
  profitLossPct: number | null;
  change: number | null;
  changePct: number | null;
  isNew: boolean;
};

const pillTrigger =
  "h-8 cursor-pointer rounded-md px-3 text-xs sm:text-sm data-[active]:bg-background data-[active]:text-foreground data-[active]:shadow-xs";

function rowsFromComparison(items: ComparisonItem[], total: number): Row[] {
  return items
    .filter((item) => item.to.current !== 0 || item.from.current !== 0)
    .map((item) => ({
      name: item.name,
      value: item.to.current,
      share: total > 0 ? (item.to.current / total) * 100 : 0,
      profitLoss: item.to.profitLoss,
      profitLossPct: item.to.profitLossPercentage,
      change: item.currentValueDiff,
      changePct: item.currentValueDiffPercentage,
      isNew: item.from.current === 0 && item.to.current > 0,
    }))
    .sort((a, b) => b.value - a.value);
}

function rowsFromStatistics(statistics: PortfolioStatistics, groupBy: GroupBy): Row[] {
  if (groupBy === "platform") {
    return statistics.platformDistribution.map((p) => ({
      name: p.platform,
      value: p.value,
      share: p.percent,
      profitLoss: null,
      profitLossPct: null,
      change: null,
      changePct: null,
      isNew: false,
    }));
  }
  return statistics.assetTypeDistribution.map((t) => {
    const perf = statistics.assetTypePerformance[t.typeName];
    return {
      name: t.typeName,
      value: t.value,
      share: t.percent,
      profitLoss: perf?.returnAmount ?? null,
      profitLossPct: perf?.avgReturnPercent ?? null,
      change: null,
      changePct: null,
      isNew: false,
    };
  });
}

function Signed({
  value,
  pct,
  money,
  hideValues,
}: {
  value: number;
  pct: number | null;
  money: (n: number) => string;
  hideValues: boolean;
}) {
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <div className={cn("flex flex-col items-end", gainTone(value))}>
      <span className="inline-flex items-center gap-0.5 font-medium">
        <Icon className="size-3.5" aria-hidden />
        {hideValues ? MASK : `${signPrefix(value)}${money(value)}`}
      </span>
      {pct !== null && !hideValues && <span className="text-xs">{signedPercent(pct)}</span>}
    </div>
  );
}

interface BreakdownTableProps {
  statistics: PortfolioStatistics;
  comparison: ComparisonSummary | null;
  comparisonLoading: boolean;
  comparisonError: string | null;
  onRetry: () => void;
  previousLabel: string;
  hideValues: boolean;
}

export function BreakdownTable({
  statistics,
  comparison,
  comparisonLoading,
  comparisonError,
  onRetry,
  previousLabel,
  hideValues,
}: BreakdownTableProps) {
  const [groupBy, setGroupBy] = useState<GroupBy>("type");
  const currency = statistics.primaryCurrency;
  const money = (n: number) => formatCurrency(Math.abs(n), currency);

  // Month-over-month columns only make sense when last month had holdings.
  const canCompare = !comparisonLoading && !!comparison?.summary && comparison.summary.from.holdingsCount > 0;
  const rows = canCompare
    ? rowsFromComparison(
        groupBy === "type" ? comparison.typeComparison : comparison.platformComparison,
        comparison.summary.to.totalCurrentValue,
      )
    : rowsFromStatistics(statistics, groupBy);
  const showChange = canCompare;
  const groupLabel = groupBy === "type" ? "Asset type" : "Platform";

  return (
    <Card className="gap-0 rounded-xl py-0">
      <CardHeader className="flex flex-col gap-3 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Rows3 className="size-4 text-primary" aria-hidden />
            Breakdown
          </CardTitle>
          <CardDescription className="text-sm">
            Value, return and change since {previousLabel} per {groupBy === "type" ? "asset type" : "platform"}
          </CardDescription>
        </div>
        <Tabs value={groupBy} onValueChange={(v) => setGroupBy(v as GroupBy)}>
          <TabsList aria-label="Group breakdown by" className="h-auto bg-muted p-1">
            <TabsTrigger value="type" className={pillTrigger}>
              By type
            </TabsTrigger>
            <TabsTrigger value="platform" className={pillTrigger}>
              By platform
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent className="px-0 py-0">
        {comparisonError && (
          <div
            role="alert"
            className="flex flex-col gap-2 border-b border-border bg-destructive/5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="flex items-start gap-2 text-foreground">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
              Couldn&apos;t load the change since {previousLabel}.
            </p>
            <Button variant="outline" size="sm" className="cursor-pointer self-start sm:self-auto" onClick={onRetry}>
              <RefreshCw className="size-3.5" aria-hidden />
              Retry
            </Button>
          </div>
        )}

        <div className="overflow-x-auto">
          <Table className="min-w-[640px]">
            <caption className="sr-only">
              {`Portfolio by ${groupLabel.toLowerCase()}${showChange ? `, with change since ${previousLabel}` : ""}`}
            </caption>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="h-10 px-4 text-xs font-semibold">{groupLabel}</TableHead>
                <TableHead className="h-10 w-[30%] px-3 text-xs font-semibold">Share</TableHead>
                <TableHead className="h-10 px-3 text-right text-xs font-semibold">Value</TableHead>
                <TableHead className="h-10 px-3 text-right text-xs font-semibold">Return</TableHead>
                <TableHead className="h-10 px-4 text-right text-xs font-semibold">
                  {`Since ${previousLabel}`}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    Nothing to break down for this month.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row, index) => (
                  <TableRow key={row.name} className="hover:bg-muted/50">
                    <TableCell className="px-4 py-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="size-2.5 shrink-0 rounded-sm"
                          style={{ backgroundColor: chartColor(index) }}
                          aria-hidden
                        />
                        <span className="truncate text-sm font-medium text-foreground">{row.name}</span>
                        {row.isNew && (
                          <span className="rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                            New
                          </span>
                        )}
                      </span>
                    </TableCell>
                    <TableCell className="px-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 min-w-12 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                          <div
                            className="h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300"
                            style={{ width: `${Math.max(row.share, 1)}%`, backgroundColor: chartColor(index) }}
                          />
                        </div>
                        <span className="w-12 shrink-0 text-right text-sm font-semibold tabular-nums">
                          {row.share.toFixed(1)}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-3 text-right text-sm font-semibold tabular-nums text-foreground">
                      {hideValues ? MASK : formatCurrency(row.value, currency)}
                    </TableCell>
                    <TableCell className="px-3 text-right text-sm tabular-nums">
                      {row.profitLoss === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <Signed value={row.profitLoss} pct={row.profitLossPct} money={money} hideValues={hideValues} />
                      )}
                    </TableCell>
                    <TableCell className="px-4 text-right text-sm tabular-nums">
                      {comparisonLoading ? (
                        <Skeleton className="ml-auto h-4 w-20" />
                      ) : row.change === null ? (
                        <span className="text-muted-foreground" title={`No data for ${previousLabel}`}>
                          —
                        </span>
                      ) : (
                        <Signed value={row.change} pct={row.isNew ? null : row.changePct} money={money} hideValues={hideValues} />
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {!comparisonLoading && !comparisonError && !canCompare && (
          <p className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
            No holdings recorded for {previousLabel}, so month-over-month change isn&apos;t available.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
