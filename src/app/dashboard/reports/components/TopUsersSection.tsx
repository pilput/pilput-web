import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, LineChart, Trophy, UserPlus, UserSearch, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { UserReport } from "@/types/report";
import { StatCard } from "@/components/dashboard/StatCard";
import { displayName } from "../utils";

interface TopUsersSectionProps {
  userReport: UserReport | null;
  isLoading: boolean;
}

const CHART_HEIGHT = 220;
const tick = { fill: "var(--muted-foreground)", fontSize: 12 };

function parseDay(value: string) {
  // "yyyy-MM-dd" as local time so labels don't shift a day in negative UTC offsets.
  const [y, m, d] = String(value).split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : new Date(value);
}

function formatTick(value: string) {
  const date = parseDay(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

type TooltipEntry = { value?: number; dataKey?: string | number };

function GrowthTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
}) {
  if (!active || !payload?.length) return null;
  const newUsers = payload.find((p) => p.dataKey === "newUsers")?.value ?? 0;
  const cumulative = payload.find((p) => p.dataKey === "cumulativeUsers")?.value ?? 0;
  return (
    <div className="min-w-40 rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1.5 font-medium text-muted-foreground">{label != null ? formatTick(String(label)) : ""}</p>
      <dl className="space-y-1">
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-1" aria-hidden />
            New users
          </dt>
          <dd className="font-semibold tabular-nums">{newUsers.toLocaleString()}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-5" aria-hidden />
            Cumulative
          </dt>
          <dd className="font-semibold tabular-nums">{cumulative.toLocaleString()}</dd>
        </div>
      </dl>
    </div>
  );
}

export function TopUsersSection({ userReport, isLoading }: TopUsersSectionProps) {
  const growthChartData = useMemo(() => userReport?.growthTrend ?? [], [userReport]);
  const periodNewUsers = growthChartData.reduce((sum, d) => sum + (d.newUsers ?? 0), 0);

  return (
    <Card className="gap-0 rounded-xl py-0">
      <CardHeader className="border-b border-border py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Trophy className="size-4 text-chart-4" aria-hidden />
          Users
        </CardTitle>
        <CardDescription className="text-sm">
          Growth and top contributors by published posts, views, and likes in the selected range.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4">
          <StatCard
            title="Total users"
            value={(userReport?.totalUsers ?? 0).toLocaleString()}
            icon={Users}
            iconClassName="bg-primary/10 text-primary"
            isLoading={isLoading}
          />
          <StatCard
            title="New this period"
            value={(userReport?.newUsersThisPeriod ?? 0).toLocaleString()}
            icon={UserPlus}
            iconClassName="bg-chart-5/10 text-chart-5"
            isLoading={isLoading}
          />
          <StatCard
            title="Active users"
            value={(userReport?.activeUsers ?? 0).toLocaleString()}
            icon={Activity}
            iconClassName="bg-chart-3/10 text-chart-3"
            isLoading={isLoading}
          />
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
            <span className="text-sm font-semibold text-foreground">User growth</span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-chart-1" aria-hidden />
              New users
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-chart-5" aria-hidden />
              Cumulative
            </span>
          </div>
          <div style={{ height: CHART_HEIGHT }} aria-busy={isLoading}>
            {isLoading ? (
              <Skeleton className="h-full w-full rounded-lg" />
            ) : growthChartData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border text-center">
                <LineChart className="size-6 text-muted-foreground" aria-hidden />
                <p className="text-sm font-medium text-foreground">No growth data for this period</p>
                <p className="text-xs text-muted-foreground">Try a wider date range.</p>
              </div>
            ) : (
              <>
                <p className="sr-only">
                  {`${periodNewUsers.toLocaleString()} new users across ${growthChartData.length} days in the selected range.`}
                </p>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthChartData} margin={{ left: 0, right: 4, top: 8, bottom: 0 }}>
                    <defs>
                      <linearGradient id="fillCumulativeUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--chart-5)" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="var(--chart-5)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      minTickGap={28}
                      tick={tick}
                      tickFormatter={formatTick}
                    />
                    <YAxis tickLine={false} axisLine={false} tickMargin={4} width={40} allowDecimals={false} tick={tick} />
                    <RechartsTooltip content={<GrowthTooltip />} cursor={{ stroke: "var(--border)", strokeWidth: 1 }} />
                    <Area
                      dataKey="cumulativeUsers"
                      type="monotone"
                      fill="url(#fillCumulativeUsers)"
                      stroke="var(--chart-5)"
                      strokeWidth={1.5}
                      activeDot={{ r: 3, strokeWidth: 0 }}
                      name="Cumulative"
                    />
                    <Area
                      dataKey="newUsers"
                      type="monotone"
                      fill="none"
                      stroke="var(--chart-1)"
                      strokeWidth={2}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      name="New users"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-border">
          <Table className="min-w-[560px]">
            <TableCaption className="sr-only">Top contributors by post count</TableCaption>
            <TableHeader className="bg-muted/40">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12">#</TableHead>
                <TableHead>Contributor</TableHead>
                <TableHead className="text-right">Posts</TableHead>
                <TableHead className="text-right">Views</TableHead>
                <TableHead className="text-right">Likes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-6" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-[160px]" /></TableCell>
                    <TableCell><Skeleton className="ml-auto h-4 w-10" /></TableCell>
                    <TableCell><Skeleton className="ml-auto h-4 w-10" /></TableCell>
                    <TableCell><Skeleton className="ml-auto h-4 w-10" /></TableCell>
                  </TableRow>
                ))
              ) : !userReport || userReport.topContributors.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5}>
                    <EmptyState
                      compact
                      icon={UserSearch}
                      title="No contributors in this period"
                      description="Pick a wider date range to see top contributors."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                userReport.topContributors.map((contributor, index) => (
                  <TableRow key={contributor.id} className="hover:bg-muted/50">
                    <TableCell className="tabular-nums text-muted-foreground">{index + 1}</TableCell>
                    <TableCell className="font-medium">{displayName(contributor)}</TableCell>
                    <TableCell className="text-right tabular-nums">{contributor.postCount.toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums">{contributor.totalViews.toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums">{contributor.totalLikes.toLocaleString()}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
