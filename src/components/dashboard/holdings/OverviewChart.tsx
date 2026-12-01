"use client";

import * as React from "react"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, type TooltipContentProps } from "recharts"
import { PieChart as PieChartIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { Holding } from "@/types/holding"
import { formatCurrency } from "@/lib/utils"
import { chartColor } from "@/lib/chart-theme"
import { cn } from "cn"

const MASK = "••••••"

interface OverviewChartProps {
  holdings: Holding[]
  currency?: string
  hideValues?: boolean
  hiddenTypes?: string[]
  onToggleType?: (typeName: string, isHidden: boolean) => void
}

function formatPercent(value: number) {
  return `${value.toFixed(value < 10 ? 1 : 0)}%`
}

type Slice = { name: string; value: number; percent: number; color: string; hidden: boolean }

export default function OverviewChart({
  holdings,
  currency = "IDR",
  hideValues = false,
  hiddenTypes: externalHiddenTypes = [],
  onToggleType,
}: OverviewChartProps) {
  // Use internal state if no external callback provided
  const [internalHiddenTypes, setInternalHiddenTypes] = React.useState<string[]>([])
  const hiddenTypes = onToggleType ? externalHiddenTypes : internalHiddenTypes

  const totalValue = React.useMemo(
    () => holdings.reduce((sum, h) => sum + parseFloat(h.current_value), 0),
    [holdings],
  )

  // Order + colors come from the full portfolio so a category keeps its color when others are hidden.
  const slices = React.useMemo<Slice[]>(() => {
    const typeMap = new Map<string, number>()
    holdings.forEach((h) => {
      const typeName = h.holding_type?.name || "Unknown"
      typeMap.set(typeName, (typeMap.get(typeName) || 0) + parseFloat(h.current_value))
    })
    return Array.from(typeMap, ([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .map((entry, index) => ({
        ...entry,
        percent: totalValue > 0 ? parseFloat(((entry.value / totalValue) * 100).toFixed(1)) : 0,
        color: chartColor(index),
        hidden: hiddenTypes.includes(entry.name),
      }))
  }, [holdings, hiddenTypes, totalValue])

  const visibleSlices = slices.filter((s) => !s.hidden)
  const visibleTotal = visibleSlices.reduce((sum, s) => sum + s.value, 0)
  const hiddenCount = slices.length - visibleSlices.length
  const shownPercent = totalValue > 0 ? (visibleTotal / totalValue) * 100 : 0

  const handleTypeToggle = (typeName: string) => {
    const isHidden = hiddenTypes.includes(typeName)
    if (onToggleType) {
      onToggleType(typeName, !isHidden)
    } else {
      setInternalHiddenTypes((prev) =>
        isHidden ? prev.filter((t) => t !== typeName) : [...prev, typeName],
      )
    }
  }

  const renderTooltipContent = ({ active, payload }: TooltipContentProps) => {
    if (!active || !payload?.length) return null
    const data = payload[0].payload as Slice
    return (
      <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
        <p className="flex items-center gap-1.5 font-medium text-muted-foreground">
          <span className="size-2 rounded-full" style={{ backgroundColor: data.color }} aria-hidden />
          {data.name}
        </p>
        <p className="mt-0.5 font-semibold tabular-nums">
          {hideValues ? MASK : formatCurrency(data.value, currency, { decimals: 0 })}
        </p>
        <p className="text-muted-foreground tabular-nums">{data.percent}% of portfolio</p>
      </div>
    )
  }

  return (
    <Card className="h-full gap-0 rounded-xl py-0">
      <CardHeader className="border-b border-border py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <PieChartIcon className="size-4 text-primary" aria-hidden />
          Asset allocation
        </CardTitle>
        <CardDescription className="text-sm">
          By asset type · select one to hide it
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4 px-4 py-4">
        {slices.length > 0 ? (
          <>
            <div className="relative mx-auto h-[200px] w-full max-w-[220px] shrink-0">
              {visibleSlices.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={visibleSlices}
                      cx="50%"
                      cy="50%"
                      innerRadius="62%"
                      outerRadius="90%"
                      paddingAngle={visibleSlices.length > 1 ? 2 : 0}
                      dataKey="value"
                      nameKey="name"
                      strokeWidth={0}
                      isAnimationActive={false}
                    >
                      {visibleSlices.map((slice) => (
                        <Cell key={slice.name} fill={slice.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip content={renderTooltipContent} cursor={false} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full rounded-full border-[22px] border-muted" aria-hidden />
              )}
              {/* Short label only: the full portfolio value already lives in the KPI row above. */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                {hiddenCount === 0 ? (
                  <>
                    <span className="text-2xl font-bold leading-none tabular-nums text-foreground">
                      {slices.length}
                    </span>
                    <span className="mt-1 text-xs text-muted-foreground">
                      asset type{slices.length === 1 ? "" : "s"}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-bold leading-none tabular-nums text-foreground">
                      {formatPercent(shownPercent)}
                    </span>
                    <span className="mt-1 text-xs text-muted-foreground">of portfolio shown</span>
                  </>
                )}
              </div>
            </div>

            {/* Legend doubles as the accessible data table for the chart */}
            <ul className="min-w-0 space-y-0.5" aria-label="Allocation by asset type">
              {slices.map((slice) => (
                <li key={slice.name}>
                  <button
                    type="button"
                    onClick={() => handleTypeToggle(slice.name)}
                    aria-pressed={!slice.hidden}
                    aria-label={`${slice.name}, ${slice.percent}% of portfolio. ${slice.hidden ? "Hidden, select to show" : "Shown, select to hide"}`}
                    className={cn(
                      "flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      slice.hidden && "text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "size-3 shrink-0 rounded-sm border-2",
                        slice.hidden && "bg-transparent!",
                      )}
                      style={{ backgroundColor: slice.color, borderColor: slice.color }}
                      aria-hidden
                    />
                    <span className={cn("min-w-0 flex-1 truncate", slice.hidden ? "line-through" : "font-medium text-foreground")}>
                      {slice.name}
                    </span>
                    <span className="hidden shrink-0 text-xs tabular-nums text-muted-foreground min-[480px]:inline lg:hidden xl:inline">
                      {hideValues ? MASK : formatCurrency(slice.value, currency, { decimals: 0 })}
                    </span>
                    <span className="w-12 shrink-0 text-right font-semibold tabular-nums">
                      {slice.percent}%
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="flex h-[220px] w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-center">
            <p className="text-sm font-medium text-foreground">No allocation data</p>
            <p className="text-xs text-muted-foreground">Add holdings to see how your portfolio is split.</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
