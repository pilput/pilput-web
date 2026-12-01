import { ArrowDownRight, ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { formatCurrency } from "@/lib/utils";
import { cn } from "cn";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { PortfolioStatistics } from "../hooks/usePortfolioStatistics";
import { MASK, gainTone, signPrefix, signedPercent } from "./value-format";

function SectionCard({
  title,
  description,
  icon: Icon,
  iconTone,
  children,
}: {
  title: string;
  description?: string;
  icon: ComponentType<{ className?: string }>;
  iconTone: string;
  children: ReactNode;
}) {
  return (
    <Card className="gap-0 rounded-xl py-0">
      <CardHeader className="border-b border-border py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Icon className={cn("size-4", iconTone)} aria-hidden />
          {title}
        </CardTitle>
        {description && <CardDescription className="text-sm">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="px-2 py-2 sm:px-3">{children}</CardContent>
    </Card>
  );
}

interface PerformerRowProps {
  rank: number;
  name: string;
  platform: string;
  returnPercent: number;
  returnAmount: number;
  currency: string;
  hideValues: boolean;
}

function PerformerRow({
  rank,
  name,
  platform,
  returnPercent,
  returnAmount,
  currency,
  hideValues,
}: PerformerRowProps) {
  const Arrow = returnPercent >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <li className="flex items-center justify-between gap-3 px-2 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="grid size-7 shrink-0 place-items-center rounded-md bg-muted text-xs font-semibold tabular-nums text-muted-foreground"
          aria-hidden
        >
          {rank}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{name}</p>
          <p className="truncate text-xs text-muted-foreground">{platform}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span className={cn("inline-flex items-center gap-0.5 text-sm font-semibold tabular-nums", gainTone(returnPercent))}>
          <Arrow className="size-3.5" aria-hidden />
          {hideValues ? MASK : signedPercent(returnPercent)}
        </span>
        {!hideValues && (
          <span className="text-xs tabular-nums text-muted-foreground">
            {signPrefix(returnAmount)}
            {formatCurrency(Math.abs(returnAmount), currency)}
          </span>
        )}
      </div>
    </li>
  );
}

function PerformerList({
  items,
  hideValues,
  empty,
  rankFrom = 1,
  descending = false,
}: {
  items: PortfolioStatistics["topPerformers"];
  hideValues: boolean;
  empty: string;
  rankFrom?: number;
  /** Worst list is shown lowest-first, so ranks count down from the bottom. */
  descending?: boolean;
}) {
  if (items.length === 0) {
    return <p className="px-2 py-6 text-center text-sm text-muted-foreground">{empty}</p>;
  }
  const last = rankFrom + items.length - 1;
  return (
    <ol className="divide-y divide-border">
      {items.map((holding, idx) => (
        <PerformerRow
          key={holding.id ?? idx}
          rank={descending ? last - idx : rankFrom + idx}
          name={holding.name}
          platform={holding.platform}
          returnPercent={holding.returnPercent}
          returnAmount={holding.returnAmount}
          currency={holding.currency}
          hideValues={hideValues}
        />
      ))}
    </ol>
  );
}

interface PerformanceSectionProps {
  statistics: PortfolioStatistics;
  hideValues: boolean;
}

export function PerformanceSection({ statistics, hideValues }: PerformanceSectionProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
      <SectionCard
        title="Top performers"
        description="Highest return on cost"
        icon={TrendingUp}
        iconTone="text-emerald-700 dark:text-emerald-400"
      >
        <PerformerList
          items={statistics.topPerformers}
          hideValues={hideValues}
          empty="No holdings to rank yet."
        />
      </SectionCard>

      <SectionCard
        title="Needs review"
        description="Lowest return on cost"
        icon={TrendingDown}
        iconTone="text-destructive"
      >
        <PerformerList
          items={statistics.worstPerformers}
          hideValues={hideValues}
          rankFrom={statistics.totalRanked - statistics.worstPerformers.length + 1}
          descending
          empty="Add more holdings to see which ones lag behind."
        />
      </SectionCard>
    </div>
  );
}
