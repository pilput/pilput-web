"use client";

import * as React from "react"
import { useRouter } from "next/navigation";
import { format, startOfMonth, subMonths } from "date-fns"
import { Heart } from "lucide-react"
import { Bar, BarChart, CartesianGrid, XAxis, ResponsiveContainer, Tooltip } from "recharts"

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
import { getToken, RemoveToken } from "@/utils/Auth"
import { apiClient, isHttpError } from "@/utils/fetch"
import { toast } from "sonner"

type LikesByMonthItem = {
  month: string
  likes: number
}

type LikesByMonthResponse = {
  success: boolean
  message?: string
  data: {
    months: number
    series: LikesByMonthItem[]
    total: number
  }
}

function monthKeysForWindow(months: number): string[] {
  const now = new Date()
  const keys: string[] = []
  for (let i = months - 1; i >= 0; i--) {
    const d = subMonths(startOfMonth(now), i)
    keys.push(format(d, "yyyy-MM"))
  }
  return keys
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number)
  if (!y || !m) return ym
  const d = new Date(y, m - 1, 1)
  return format(d, "MMM yyyy")
}

function formatMonthShort(ym: string): string {
  const [y, m] = ym.split("-").map(Number)
  if (!y || !m) return ym
  const d = new Date(y, m - 1, 1)
  return format(d, "MMM")
}

type LikesTooltipProps = {
  active?: boolean
  payload?: Array<{ payload?: { monthKey?: string; count?: number } }>
}

function LikesTooltip({ active, payload }: LikesTooltipProps) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload
  const key = row?.monthKey
  const count = row?.count ?? 0
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="font-medium text-muted-foreground">
        {key ? formatMonthLabel(key) : "Month"}
      </p>
      <p className="mt-0.5 font-semibold tabular-nums">
        {count.toLocaleString()} {count === 1 ? "like" : "likes"}
      </p>
    </div>
  )
}

const MONTH_OPTIONS = [
  { value: "6", label: "Last 6 months" },
  { value: "12", label: "Last 12 months" },
  { value: "24", label: "Last 24 months" },
]

export default function LikeChart() {
  const router = useRouter()
  const [months, setMonths] = React.useState(12)
  const [isLoading, setIsLoading] = React.useState(true)
  const [chartData, setChartData] = React.useState<
    { monthKey: string; count: number }[]
  >([])

  React.useEffect(() => {
    let cancelled = false

    async function load() {
      setIsLoading(true)
      try {
        const { data } = await apiClient.get<LikesByMonthResponse>(
          "/api/posts/me/analytics/likes-by-month",
          {
            params: { months },
            headers: {
              Authorization: `Bearer ${getToken()}`,
            },
          },
        )

        if (cancelled) return

        if (!data.success || !data.data || !Array.isArray(data.data.series)) {
          toast.error("Could not load likes chart")
          setChartData([])
          return
        }

        const byMonth = new Map<string, number>()
        for (const row of data.data.series) {
          if (row?.month) {
            byMonth.set(row.month, row.likes ?? 0)
          }
        }

        const keys = monthKeysForWindow(months)
        const merged = keys.map((monthKey) => ({
          monthKey,
          count: byMonth.get(monthKey) ?? 0,
        }))

        setChartData(merged)
      } catch (error) {
        if (cancelled) return
        if (isHttpError(error)) {
          if (error.response?.status === 401) {
            RemoveToken()
            router.push("/login")
            return
          }
          if (error.response?.status === 403) {
            router.push("/forbidden")
            return
          }
        }
        toast.error("Could not load likes chart")
        setChartData([])
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [months, router])

  const totalLikes = chartData.reduce((sum, row) => sum + row.count, 0)
  const bestMonth = chartData.reduce<{ monthKey: string; count: number } | null>(
    (best, row) => (row.count > (best?.count ?? 0) ? row : best),
    null,
  )

  return (
    <Card className="h-full min-h-[420px] gap-0 rounded-xl py-0">
      <CardHeader className="flex flex-col gap-3 border-b border-border py-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Heart className="size-4 text-rose-600 dark:text-rose-400" aria-hidden />
            Likes by month
          </CardTitle>
          <CardDescription className="text-sm">
            Likes received on your posts
          </CardDescription>
        </div>
        <Select
          value={String(months)}
          onValueChange={(v) => v !== null && setMonths(Number(v))}
          items={MONTH_OPTIONS}
        >
          <SelectTrigger className="h-9 w-full cursor-pointer" aria-label="Number of months to show">
            <SelectValue placeholder="Range" />
          </SelectTrigger>
          <SelectContent>
            {MONTH_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value} className="cursor-pointer">
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4 px-4 py-4">
        <div>
          {isLoading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <p className="text-2xl font-bold leading-8 tracking-tight tabular-nums text-foreground">
              {totalLikes.toLocaleString()}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            {totalLikes === 1 ? "like" : "likes"} in the last {months} months
          </p>
        </div>

        <div className="relative min-h-[200px] flex-1" aria-busy={isLoading}>
          {isLoading ? (
            <Skeleton className="absolute inset-0 rounded-lg" />
          ) : totalLikes === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border px-4 text-center">
              <p className="text-sm font-medium text-foreground">No likes yet</p>
              <p className="text-xs text-muted-foreground">Likes on your posts will show up here.</p>
            </div>
          ) : (
            <>
              <p className="sr-only">
                {`${totalLikes} likes in the last ${months} months`}
                {bestMonth ? `, most in ${formatMonthLabel(bestMonth.monthKey)} with ${bestMonth.count}.` : "."}
              </p>
              <div className="absolute inset-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ left: 0, right: 0, top: 4, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="monthKey"
                      tickLine={false}
                      tickMargin={8}
                      axisLine={false}
                      minTickGap={8}
                      tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                      tickFormatter={(value: string) => formatMonthShort(value)}
                    />
                    <Tooltip
                      cursor={{ fill: "var(--muted)", opacity: 0.6 }}
                      content={<LikesTooltip />}
                    />
                    <Bar dataKey="count" name="Likes" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>

        {!isLoading && bestMonth && (
          <p className="text-xs text-muted-foreground">
            Best month:{" "}
            <span className="font-medium text-foreground">{formatMonthLabel(bestMonth.monthKey)}</span>{" "}
            ({bestMonth.count.toLocaleString()})
          </p>
        )}
      </CardContent>
    </Card>
  )
}
