"use client";

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts"
import { LineChart } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { postsStore } from "@/stores/posts-store"
import { RANGE_DAYS, RANGE_OPTIONS, type ViewsRange } from "./views-range"

const CHART_HEIGHT = 280

const numberFormat = new Intl.NumberFormat("en-US")

function parseDay(value: string) {
  // "yyyy-MM-dd" parsed as local time so labels don't shift a day in negative UTC offsets.
  const [y, m, d] = value.split("-").map(Number)
  return y && m && d ? new Date(y, m - 1, d) : new Date(value)
}

function formatTick(value: string) {
  return parseDay(value).toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

type TooltipPayload = { value?: number; dataKey?: string | number }

function ViewsTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string | number
}) {
  if (!active || !payload?.length) return null
  const daily = payload.find((p) => p.dataKey === "views")?.value ?? 0
  const cumulative = payload.find((p) => p.dataKey === "cumulative_views")?.value ?? 0
  const date =
    label != null
      ? parseDay(String(label)).toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : ""

  return (
    <div className="min-w-44 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1.5 font-medium text-muted-foreground">{date}</p>
      <dl className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-1" aria-hidden />
            Daily views
          </dt>
          <dd className="font-semibold tabular-nums">{numberFormat.format(daily)}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5">
            <span className="h-0.5 w-2.5 border-t-2 border-dashed border-chart-5" aria-hidden />
            Cumulative
          </dt>
          <dd className="font-semibold tabular-nums">{numberFormat.format(cumulative)}</dd>
        </div>
      </dl>
    </div>
  )
}

export default function PostViewsChart({
  range,
  onRangeChange,
}: {
  range: ViewsRange
  onRangeChange: (range: ViewsRange) => void
}) {
  const analytics = postsStore((state) => state.analytics)
  const analyticsLoading = postsStore((state) => state.analyticsLoading)

  const chartData = analytics?.view_trend ?? []
  const periodViews = chartData.reduce((sum, d) => sum + d.views, 0)
  const peak = chartData.reduce<{ date: string; views: number } | null>(
    (best, d) => (d.views > (best?.views ?? 0) ? d : best),
    null,
  )
  const hasViews = periodViews > 0
  const showSkeleton = analyticsLoading && chartData.length === 0

  return (
    <Card className="gap-0 rounded-xl py-0">
      <CardHeader className="flex flex-col gap-3 border-b border-border py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <LineChart className="size-4 text-primary" aria-hidden />
            Views over time
          </CardTitle>
          <CardDescription className="text-sm">
            Daily views and running total across all your posts
          </CardDescription>
        </div>
        <Select
          value={range}
          onValueChange={(value) => value !== null && onRangeChange(value as ViewsRange)}
          items={RANGE_OPTIONS}
        >
          <SelectTrigger className="h-9 w-full cursor-pointer sm:w-[150px]" aria-label="Time range">
            <SelectValue placeholder="Select range" />
          </SelectTrigger>
          <SelectContent>
            {RANGE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value} className="cursor-pointer">
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>

      <CardContent className="px-2 pb-4 pt-4 sm:px-6">
        {/* Inline legend + headline numbers; replaces the Recharts legend so it's readable and accessible. */}
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 px-2 text-xs text-muted-foreground sm:px-0">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-1" aria-hidden />
            Daily views
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed border-chart-5" aria-hidden />
            Cumulative
          </span>
          {hasViews && (
            <span className="ml-auto tabular-nums">
              <span className="font-semibold text-foreground">{numberFormat.format(periodViews)}</span>{" "}
              views in {RANGE_DAYS[range]} days
              {peak && <> · peak {numberFormat.format(peak.views)} on {formatTick(peak.date)}</>}
            </span>
          )}
        </div>

        <div
          className="relative"
          style={{ height: CHART_HEIGHT }}
          aria-busy={analyticsLoading}
        >
          {showSkeleton ? (
            <Skeleton className="h-full w-full rounded-lg" />
          ) : !hasViews ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-center">
              <LineChart className="size-6 text-muted-foreground" aria-hidden />
              <p className="text-sm font-medium text-foreground">No views in this period</p>
              <p className="max-w-xs text-xs text-muted-foreground">
                Try a longer range, or share a post to start getting readers.
              </p>
            </div>
          ) : (
            <>
              <p className="sr-only">
                {`${numberFormat.format(periodViews)} views over the last ${RANGE_DAYS[range]} days`}
                {peak ? `, peaking at ${peak.views} on ${formatTick(peak.date)}.` : "."}
              </p>
              <ResponsiveContainer
                width="100%"
                height="100%"
                className={analyticsLoading ? "opacity-60 transition-opacity" : "transition-opacity"}
              >
                <AreaChart data={chartData} margin={{ left: 0, right: 4, top: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fillViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={28}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    tickFormatter={formatTick}
                  />
                  <YAxis
                    yAxisId="views"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={4}
                    width={40}
                    allowDecimals={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  />
                  <YAxis
                    yAxisId="cumulative"
                    orientation="right"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={4}
                    width={44}
                    allowDecimals={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  />
                  <Tooltip
                    content={<ViewsTooltip />}
                    cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
                  />
                  <Area
                    yAxisId="views"
                    dataKey="views"
                    type="monotone"
                    fill="url(#fillViews)"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    name="Daily views"
                  />
                  <Area
                    yAxisId="cumulative"
                    dataKey="cumulative_views"
                    type="monotone"
                    fill="none"
                    stroke="var(--chart-5)"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    activeDot={{ r: 3, strokeWidth: 0 }}
                    name="Cumulative"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
