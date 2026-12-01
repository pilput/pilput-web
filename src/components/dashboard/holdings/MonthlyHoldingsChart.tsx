"use client";

import * as React from "react";
import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from "recharts";
import { AlertCircle, LineChart as LineChartIcon, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/utils/fetch";
import { getToken } from "@/utils/Auth";
import type { HoldingMonthlyDataResponse } from "@/types/holding";
import { parseDecimal } from "@/types/holding";

/** "YYYY-MM" from input type="month" -> { month, year } */
function parseMonthValue(value: string): { month: number; year: number } | null {
  if (!value || value.length < 7) return null;
  const [y, m] = value.split("-").map(Number);
  if (!m || !y) return null;
  return { month: m, year: y };
}

type MonthlyChartPoint = {
  month: number;
  year: number;
  date: string;
  totalCurrentValue: number;
  totalInvested: number;
  holdingsCount: number;
  label: string;
};

interface MonthlyHoldingsChartProps {
  hideValues?: boolean;
  /** Filter: start of date range (inclusive) */
  startMonth?: number;
  startYear?: number;
  /** Filter: end of date range (inclusive) */
  endMonth?: number;
  endYear?: number;
}

const maskValue = () => "••••••";

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "YYYY-MM" -> "Jan 2025" */
function formatMonthLabel(value: string): string {
  const s = String(value);
  const match = s.match(/^(\d{4})-(\d{2})$/);
  if (match) {
    const year = match[1];
    const monthIndex = parseInt(match[2], 10) - 1;
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${MONTH_LABELS[monthIndex]} ${year}`;
    }
  }
  return s;
}

type DateFilter = {
  startMonth?: number;
  startYear?: number;
  endMonth?: number;
  endYear?: number;
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: MonthlyChartPoint }>;
  label?: string;
  hideValues: boolean;
}

const SERIES = [
  { key: "totalInvested", name: "Total invested", color: "var(--chart-5)", dashed: false },
  { key: "totalCurrentValue", name: "Current value", color: "var(--chart-1)", dashed: false },
  { key: "holdingsCount", name: "Holdings count", color: "var(--chart-4)", dashed: true },
] as const;

function compact(value: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function SeriesSwatch({ color, dashed }: { color: string; dashed: boolean }) {
  return dashed ? (
    <span className="w-3 border-t-2 border-dashed" style={{ borderColor: color }} aria-hidden />
  ) : (
    <span className="size-2 rounded-full" style={{ backgroundColor: color }} aria-hidden />
  );
}

const CustomTooltip = ({ active, payload, label, hideValues }: CustomTooltipProps) => {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const rows = [
    { ...SERIES[1], value: hideValues ? maskValue() : point.totalCurrentValue.toLocaleString() },
    { ...SERIES[0], value: hideValues ? maskValue() : point.totalInvested.toLocaleString() },
    { ...SERIES[2], value: point.holdingsCount.toLocaleString() },
  ];

  return (
    <div className="min-w-48 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1.5 font-medium text-muted-foreground">{formatMonthLabel(label ?? "")}</p>
      <dl className="space-y-1">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center justify-between gap-4">
            <dt className="flex items-center gap-1.5">
              <SeriesSwatch color={row.color} dashed={row.dashed} />
              {row.name}
            </dt>
            <dd className="font-semibold tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

export default function MonthlyHoldingsChart({
  hideValues = false,
  startMonth: startMonthProp,
  startYear: startYearProp,
  endMonth: endMonthProp,
  endYear: endYearProp,
}: MonthlyHoldingsChartProps) {
  const [data, setData] = React.useState<MonthlyChartPoint[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadKey, setReloadKey] = React.useState(0);

  const propsFilter = React.useMemo(
    (): DateFilter => ({
      ...(startMonthProp != null && { startMonth: startMonthProp }),
      ...(startYearProp != null && { startYear: startYearProp }),
      ...(endMonthProp != null && { endMonth: endMonthProp }),
      ...(endYearProp != null && { endYear: endYearProp }),
    }),
    [startMonthProp, startYearProp, endMonthProp, endYearProp]
  );

  const [appliedFilter, setAppliedFilter] = React.useState<DateFilter>(() => propsFilter);
  const [prevPropsFilter, setPrevPropsFilter] = React.useState<DateFilter>(propsFilter);
  const [draft, setDraft] = React.useState({ startDate: "", endDate: "" });

  const isFilterDifferent =
    propsFilter.startMonth !== prevPropsFilter.startMonth ||
    propsFilter.startYear !== prevPropsFilter.startYear ||
    propsFilter.endMonth !== prevPropsFilter.endMonth ||
    propsFilter.endYear !== prevPropsFilter.endYear;

  if (isFilterDifferent) {
    setPrevPropsFilter(propsFilter);
    setAppliedFilter(Object.keys(propsFilter).length > 0 ? propsFilter : appliedFilter);
  }

  const filter = Object.keys(propsFilter).length > 0 ? propsFilter : appliedFilter;

  React.useEffect(() => {
    let isCancelled = false;

    async function fetchMonthlyHoldings() {
      try {
        setIsLoading(true);
        setError(null);
        const token = getToken();
        const params: Record<string, number> = {};
        if (filter.startMonth != null) params.startMonth = filter.startMonth;
        if (filter.startYear != null) params.startYear = filter.startYear;
        if (filter.endMonth != null) params.endMonth = filter.endMonth;
        if (filter.endYear != null) params.endYear = filter.endYear;

        const response = await apiClient.get<{
          success: boolean;
          data: HoldingMonthlyDataResponse[];
        }>("/api/holdings/monthly", {
          ...(Object.keys(params).length > 0 && { params }),
          ...(token && { headers: { Authorization: `Bearer ${token}` } }),
        });
        if (!isCancelled) {
          const items = response.data?.success ? response.data.data : [];
          setData(
            items.map((item) => ({
              month: item.month,
              year: item.year,
              date:
                item.date ??
                `${item.year}-${String(item.month).padStart(2, "0")}`,
              totalCurrentValue: parseDecimal(item.totalCurrentValue),
              totalInvested: parseDecimal(item.totalInvested),
              holdingsCount: item.holdingsCount,
              label:
                item.date ??
                `${item.year}-${String(item.month).padStart(2, "0")}`,
            })),
          );
        }
      } catch (err) {
        if (!isCancelled) {
          setError("Failed to load monthly holdings data");
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    fetchMonthlyHoldings();

    return () => {
      isCancelled = true;
    };
  }, [filter.startMonth, filter.startYear, filter.endMonth, filter.endYear, reloadKey]);

  const handleApplyFilter = () => {
    const start = parseMonthValue(draft.startDate);
    const end = parseMonthValue(draft.endDate);
    setAppliedFilter({
      ...(start && { startMonth: start.month, startYear: start.year }),
      ...(end && { endMonth: end.month, endYear: end.year }),
    });
  };

  const handleClearFilter = () => {
    setDraft({ startDate: "", endDate: "" });
    setAppliedFilter({});
  };

  const hasFilter =
    filter.startMonth != null ||
    filter.startYear != null ||
    filter.endMonth != null ||
    filter.endYear != null;
  const canUseFilterUI = Object.keys(propsFilter).length === 0;

  const chartData = data;
  const latest = chartData.at(-1);

  return (
    <Card className="h-full gap-0 rounded-xl py-0">
      <CardHeader className="border-b border-border py-4">
        <div className="flex flex-col gap-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <LineChartIcon className="size-4 text-primary" aria-hidden />
              Monthly performance
            </CardTitle>
            <CardDescription className="text-sm">
              Total invested vs current value per month
            </CardDescription>
          </div>
          {canUseFilterUI && (
            <div className="flex flex-wrap items-end gap-2 sm:gap-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="monthly-chart-from" className="text-xs text-muted-foreground">
                  From
                </Label>
                <Input
                  id="monthly-chart-from"
                  type="month"
                  className="h-10 w-[150px] text-sm sm:w-[160px]"
                  value={draft.startDate}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, startDate: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="monthly-chart-to" className="text-xs text-muted-foreground">
                  To
                </Label>
                <Input
                  id="monthly-chart-to"
                  type="month"
                  className="h-10 w-[150px] text-sm sm:w-[160px]"
                  value={draft.endDate}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, endDate: e.target.value }))
                  }
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                className="h-10 cursor-pointer"
                onClick={handleApplyFilter}
              >
                Apply
              </Button>
              {hasFilter && (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 cursor-pointer"
                  onClick={handleClearFilter}
                >
                  Clear
                </Button>
              )}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col px-2 py-4 sm:px-4">
        <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-2 text-xs text-muted-foreground">
          {SERIES.map((item) => (
            <span key={item.key} className="inline-flex items-center gap-1.5">
              <SeriesSwatch color={item.color} dashed={item.dashed} />
              {item.name}
            </span>
          ))}
        </div>

        <div className="relative h-[260px] w-full" aria-busy={isLoading}>
          {isLoading ? (
            <Skeleton className="h-full w-full rounded-lg" />
          ) : error ? (
            <div
              role="alert"
              className="flex h-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-destructive/30 bg-destructive/5 px-4 text-center"
            >
              <p className="flex items-center gap-2 text-sm text-foreground">
                <AlertCircle className="size-4 text-destructive" aria-hidden />
                {error}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="cursor-pointer"
                onClick={() => setReloadKey((k) => k + 1)}
              >
                <RefreshCw className="size-3.5" aria-hidden />
                Retry
              </Button>
            </div>
          ) : chartData.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border px-4 text-center">
              <p className="text-sm font-medium text-foreground">No monthly data yet</p>
              <p className="text-xs text-muted-foreground">
                {hasFilter ? "Try a wider date range." : "Add holdings to start tracking month by month."}
              </p>
            </div>
          ) : (
            <>
              {!hideValues && latest && (
                <p className="sr-only">
                  {`${chartData.length} months shown. Latest, ${formatMonthLabel(latest.label)}: ` +
                    `current value ${latest.totalCurrentValue.toLocaleString()}, ` +
                    `invested ${latest.totalInvested.toLocaleString()}, ${latest.holdingsCount} holdings.`}
                </p>
              )}
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={16}
                    tickFormatter={formatMonthLabel}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  />
                  <YAxis
                    yAxisId="value"
                    domain={[0, "auto"]}
                    hide={hideValues}
                    width={48}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={compact}
                    tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  />
                  <YAxis yAxisId="count" domain={[0, "auto"]} orientation="right" hide />
                  <RechartsTooltip
                    content={<CustomTooltip hideValues={hideValues} />}
                    cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
                  />
                  {SERIES.map((series) => (
                    <Line
                      key={series.key}
                      yAxisId={series.key === "holdingsCount" ? "count" : "value"}
                      type="monotone"
                      dataKey={series.key}
                      name={series.name}
                      stroke={series.color}
                      strokeWidth={series.dashed ? 1.5 : 2}
                      strokeDasharray={series.dashed ? "4 4" : undefined}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
