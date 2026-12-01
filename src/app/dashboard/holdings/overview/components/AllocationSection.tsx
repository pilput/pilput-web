import { ArrowDownRight, ArrowUpRight, Coins, Info } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { cn } from "cn";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Holding } from "@/types/holding";
import OverviewChart from "@/components/dashboard/holdings/OverviewChart";
import type { PortfolioStatistics } from "../hooks/usePortfolioStatistics";
import { MASK, gainTone, signedPercent } from "./value-format";

interface AllocationCardProps {
  statistics: PortfolioStatistics;
  holdings: Holding[];
  hideValues: boolean;
}

/** Asset-type donut, or an explanation when currencies are mixed and a combined split would mislead. */
export function AllocationCard({ statistics, holdings, hideValues }: AllocationCardProps) {
  if (statistics.currencyCount > 1) {
    return (
      <Card className="h-full gap-0 rounded-xl py-0">
        <CardHeader className="border-b border-border py-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Info className="size-4 text-amber-700 dark:text-amber-400" aria-hidden />
            Asset allocation
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col justify-center gap-1 px-4 py-6 text-sm" role="note">
          <p className="font-medium text-foreground">Not available for mixed currencies</p>
          <p className="text-muted-foreground">
            Your holdings use {statistics.currencyCount} currencies. Without a shared base currency a combined split
            would be misleading — see the per-currency summary below.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <OverviewChart holdings={holdings} currency={statistics.primaryCurrency} hideValues={hideValues} />
  );
}

/** Per-currency totals; only rendered for multi-currency portfolios. */
export function CurrencyBreakdown({
  statistics,
  hideValues,
}: {
  statistics: PortfolioStatistics;
  hideValues: boolean;
}) {
  const entries = Object.entries(statistics.currencyBreakdown).sort((a, b) => b[1].current - a[1].current);

  return (
    <Card className="gap-0 rounded-xl py-0">
      <CardHeader className="border-b border-border py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Coins className="size-4 text-primary" aria-hidden />
          By currency
        </CardTitle>
        <CardDescription className="text-sm">Values are shown per currency and never summed across them.</CardDescription>
      </CardHeader>
      <CardContent className="px-4 py-4">
        <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {entries.map(([currency, data]) => {
            const retPct = data.invested > 0 ? (data.returnAmount / data.invested) * 100 : 0;
            const Arrow = retPct >= 0 ? ArrowUpRight : ArrowDownRight;
            return (
              <li key={currency} className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{currency}</span>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {data.count} asset{data.count === 1 ? "" : "s"}
                  </span>
                </div>
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Value</dt>
                    <dd className="font-medium tabular-nums">
                      {hideValues ? MASK : formatCurrency(data.current, currency)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Return</dt>
                    <dd className={cn("inline-flex items-center gap-0.5 font-semibold tabular-nums", gainTone(retPct))}>
                      <Arrow className="size-3.5" aria-hidden />
                      {hideValues ? MASK : signedPercent(retPct)}
                    </dd>
                  </div>
                </dl>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
