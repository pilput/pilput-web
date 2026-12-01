import { ArrowDownRight, ArrowUpRight, Layers, Minus, PiggyBank, TrendingUp, Wallet } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { formatCurrency } from "@/lib/utils";
import { cn } from "cn";
import { Skeleton } from "@/components/ui/skeleton";
import type { ComparisonSummary } from "@/types/holding-comparison";
import type { PortfolioStatistics } from "../hooks/usePortfolioStatistics";
import { MASK, gainTone, signPrefix, signedPercent } from "./value-format";

interface OverviewHeroProps {
  statistics: PortfolioStatistics;
  hideValues: boolean;
  /** Month-over-month data; `undefined` while loading, `null` when unavailable. */
  comparison: ComparisonSummary["summary"] | null | undefined;
  /** Short label for the previous month, e.g. "Sep". */
  previousLabel: string;
}

function Tile({
  label,
  icon: Icon,
  iconTone,
  value,
  footer,
}: {
  label: string;
  icon: ComponentType<{ className?: string }>;
  iconTone: string;
  value: ReactNode;
  footer: ReactNode;
}) {
  return (
    <li className="flex min-h-[132px] min-w-0 flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</span>
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", iconTone)}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="min-w-0 space-y-1.5">
        {value}
        <div className="min-h-4 text-xs text-muted-foreground">{footer}</div>
      </div>
    </li>
  );
}

/** "▲ +4.2% vs Sep" — sign + arrow + color, never color alone. */
function Delta({
  value,
  text,
  suffix,
  hideValues,
}: {
  value: number;
  text: string;
  suffix: string;
  hideValues: boolean;
}) {
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <span className="inline-flex max-w-full items-center gap-1">
      <span className={cn("inline-flex items-center gap-0.5 font-semibold tabular-nums", gainTone(value))}>
        <Icon className="size-3.5 shrink-0" aria-hidden />
        {hideValues ? MASK : text}
      </span>
      <span className="truncate">{suffix}</span>
    </span>
  );
}

export function OverviewHero({ statistics, hideValues, comparison, previousLabel }: OverviewHeroProps) {
  const currency = statistics.primaryCurrency;
  const ret = statistics.totalReturn;
  const retPct = statistics.totalReturnPercent;
  const vs = `vs ${previousLabel}`;
  const valueClass =
    "truncate text-xl font-bold leading-8 tracking-tight tabular-nums text-foreground sm:text-2xl";

  // Only show a delta when last month actually had holdings; otherwise "+100%" is noise.
  const hasPrevious = !!comparison && comparison.from.holdingsCount > 0;
  const loadingDelta = comparison === undefined;

  const footer = (delta: ReactNode, fallback: ReactNode) =>
    loadingDelta ? <Skeleton className="h-4 w-24" /> : hasPrevious ? delta : fallback;

  const money = (n: number) => formatCurrency(Math.abs(n), currency);

  return (
    <section aria-label="Portfolio summary">
      <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        <Tile
          label="Portfolio value"
          icon={Wallet}
          iconTone="bg-primary/10 text-primary"
          value={<p className={valueClass}>{hideValues ? MASK : formatCurrency(statistics.totalCurrent, currency)}</p>}
          footer={footer(
            comparison && (
              <Delta
                value={comparison.currentValueDiff}
                text={signedPercent(comparison.currentValueDiffPercentage)}
                suffix={vs}
                hideValues={hideValues}
              />
            ),
            "Current market value",
          )}
        />

        <Tile
          label="Total invested"
          icon={PiggyBank}
          iconTone="bg-chart-5/10 text-chart-5"
          value={<p className={valueClass}>{hideValues ? MASK : formatCurrency(statistics.totalInvested, currency)}</p>}
          footer={footer(
            comparison && (
              <Delta
                value={comparison.investedDiff}
                text={`${signPrefix(comparison.investedDiff)}${money(comparison.investedDiff)}`}
                suffix={vs}
                hideValues={hideValues}
              />
            ),
            "Cost basis",
          )}
        />

        <Tile
          label="Total return"
          icon={TrendingUp}
          iconTone={cn(ret > 0 ? "bg-emerald-500/10" : ret < 0 ? "bg-destructive/10" : "bg-muted", gainTone(ret))}
          value={
            <p className={cn(valueClass, "flex items-baseline gap-2")}>
              <span className={cn("truncate", gainTone(ret))}>
                {hideValues ? MASK : `${signPrefix(ret)}${money(ret)}`}
              </span>
              <span className={cn("shrink-0 text-sm font-semibold", gainTone(retPct))}>
                {hideValues ? "" : signedPercent(retPct, 2)}
              </span>
            </p>
          }
          footer={footer(
            comparison && (
              <Delta
                value={comparison.profitLossDiff}
                text={`${signPrefix(comparison.profitLossDiff)}${money(comparison.profitLossDiff)}`}
                suffix={vs}
                hideValues={hideValues}
              />
            ),
            "Profit / loss on cost",
          )}
        />

        <Tile
          label="Assets"
          icon={Layers}
          iconTone="bg-chart-4/10 text-chart-4"
          value={
            <p className={valueClass}>
              {statistics.totalAssets}
              <span className="ml-1.5 text-sm font-medium text-muted-foreground">
                on {statistics.totalPlatforms} platform{statistics.totalPlatforms === 1 ? "" : "s"}
              </span>
            </p>
          }
          footer={footer(
            comparison && (
              <Delta
                value={comparison.holdingsCountDiff}
                text={`${signPrefix(comparison.holdingsCountDiff)}${Math.abs(comparison.holdingsCountDiff)}`}
                suffix={vs}
                hideValues={false}
              />
            ),
            `${statistics.totalAssetTypes} asset type${statistics.totalAssetTypes === 1 ? "" : "s"}`,
          )}
        />
      </ul>
    </section>
  );
}
