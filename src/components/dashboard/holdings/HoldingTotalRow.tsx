import { TableCell, TableRow } from "@/components/ui/table";
import type { Holding } from "@/types/holding";
import { formatCurrency } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

interface HoldingTotalRowProps {
  holdings: Holding[];
  hideValues?: boolean;
}

export default function HoldingTotalRow({ holdings, hideValues = false }: HoldingTotalRowProps) {
  const totalInvested = holdings.reduce(
    (sum, holding) => sum + parseFloat(holding.invested_amount),
    0
  );
  const totalCurrent = holdings.reduce(
    (sum, holding) => sum + parseFloat(holding.current_value),
    0
  );
  const hasGainAmounts = holdings.every(
    (h) => h.gain_amount != null && h.gain_amount !== ""
  );
  const totalRealized = hasGainAmounts
    ? holdings.reduce(
        (sum, holding) => sum + parseFloat(holding.gain_amount ?? "0"),
        0
      )
    : totalCurrent - totalInvested;
  const totalPercent =
    totalInvested > 0
      ? hasGainAmounts
        ? (totalRealized / totalInvested) * 100
        : ((totalCurrent - totalInvested) / totalInvested) * 100
      : 0;

  // Get the most common currency from holdings, default to IDR
  const mostCommonCurrency =
    holdings.length > 0
      ? holdings.reduce((acc, holding) => {
          acc[holding.currency] = (acc[holding.currency] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
      : {};
  const primaryCurrency =
    Object.keys(mostCommonCurrency).length > 0
      ? Object.entries(mostCommonCurrency).sort((a, b) => b[1] - a[1])[0][0]
      : "IDR";

  const maskValue = () => "••••••";
  const sign = (v: number) => (v > 0 ? "+" : v < 0 ? "\u2212" : "");
  const tone = (v: number) =>
    hideValues
      ? "text-foreground"
      : v > 0
        ? "text-emerald-700 dark:text-emerald-400"
        : v < 0
          ? "text-rose-700 dark:text-rose-400"
          : "text-muted-foreground";

  return (
    <TableRow className="border-t-2 border-border bg-muted/50 font-semibold hover:bg-muted/50">
      <TableCell colSpan={4} className="px-2 py-3 text-right text-sm font-semibold text-foreground">
        Total
        <span className="ml-1 text-xs font-normal text-muted-foreground">({primaryCurrency})</span>
      </TableCell>
      <TableCell className="px-2 text-right text-sm tabular-nums">
        {hideValues ? maskValue() : formatCurrency(totalInvested, primaryCurrency, { showSymbol: false })}
      </TableCell>
      <TableCell className="px-2 text-right text-sm tabular-nums">
        {hideValues ? maskValue() : formatCurrency(totalCurrent, primaryCurrency, { showSymbol: false })}
      </TableCell>
      <TableCell className={`px-2 text-right text-sm tabular-nums ${tone(totalRealized)}`}>
        {hideValues
          ? maskValue()
          : `${sign(totalRealized)}${formatCurrency(Math.abs(totalRealized), primaryCurrency, { showSymbol: false })}`}
      </TableCell>
      <TableCell className={`px-2 text-right text-sm tabular-nums ${tone(totalPercent)}`}>
        {hideValues ? (
          maskValue()
        ) : (
          <span className="inline-flex items-center justify-end gap-0.5">
            {totalPercent > 0 ? (
              <ArrowUpRight className="size-3.5" aria-hidden />
            ) : totalPercent < 0 ? (
              <ArrowDownRight className="size-3.5" aria-hidden />
            ) : null}
            {sign(totalPercent)}
            {Math.abs(totalPercent).toFixed(2)}%
          </span>
        )}
      </TableCell>
      <TableCell colSpan={2}></TableCell>
    </TableRow>
  );
}
