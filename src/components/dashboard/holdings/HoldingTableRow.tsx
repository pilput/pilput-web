import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell, TableRow } from "@/components/ui/table";
import { ArrowDownRight, ArrowUpRight, ChevronDown } from "lucide-react";
import type { Holding } from "@/types/holding";
import HoldingActionComponent from "./action";
import HoldingExpandedRow from "./HoldingExpandedRow";
import { formatCurrency, getPlatformColor, getHoldingTypeColor } from "@/lib/utils";
import { cn } from "cn";

interface HoldingTableRowProps {
  holding: Holding;
  index: number;
  expandedRows: Set<number>;
  toggleExpand: (id: number) => void;
  onEdit: (holding: Holding) => void;
  hideValues?: boolean;
}

export default function HoldingTableRow({
  holding,
  index,
  expandedRows,
  toggleExpand,
  onEdit,
  hideValues = false,
}: HoldingTableRowProps) {
  const invested = parseFloat(holding.invested_amount);
  const current = parseFloat(holding.current_value);
  const realized =
    holding.gain_amount != null && holding.gain_amount !== ""
      ? parseFloat(holding.gain_amount)
      : current - invested;
  const percent =
    holding.gain_percent != null && holding.gain_percent !== ""
      ? parseFloat(holding.gain_percent)
      : invested > 0
        ? ((current - invested) / invested) * 100
        : 0;

  const maskValue = () => "••••••";
  const isExpanded = expandedRows.has(holding.id);
  const sign = (v: number) => (v > 0 ? "+" : v < 0 ? "\u2212" : "");
  const tone = (v: number) =>
    hideValues
      ? "text-foreground"
      : v > 0
        ? "text-emerald-700 dark:text-emerald-400"
        : v < 0
          ? "text-rose-700 dark:text-rose-400"
          : "text-muted-foreground";

  const mainRow = (
    <TableRow
      key={holding.id.toString()}
      data-state={isExpanded ? "selected" : undefined}
      className="group transition-colors hover:bg-muted/40"
    >
      <TableCell className="w-10 px-2 text-center text-xs font-medium tabular-nums text-muted-foreground">
        {index}
      </TableCell>
      <TableCell className="min-w-[180px] px-2 py-3">
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium text-foreground">{holding.name}</span>
          {holding.symbol && (
            <span className="font-mono text-xs uppercase text-muted-foreground">
              {holding.symbol}
            </span>
          )}
          {holding.notes && (
            <span className="max-w-[220px] truncate text-xs text-muted-foreground" title={holding.notes}>
              {holding.notes}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className="px-2">
        <Badge
          variant="secondary"
          className={`${getPlatformColor(holding.platform)} rounded-md border px-2 py-0.5 text-[11px] font-semibold`}
        >
          {holding.platform}
        </Badge>
      </TableCell>
      <TableCell className="px-2">
        {holding.holding_type ? (
          <Badge
            variant="secondary"
            className={cn(
              getHoldingTypeColor(holding.holding_type.name),
              "rounded-md border px-2 py-0.5 text-[11px] font-medium",
            )}
          >
            {holding.holding_type.name}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="px-2 text-right text-sm tabular-nums">
        {hideValues ? maskValue() : formatCurrency(invested, holding.currency, { showSymbol: false })}
      </TableCell>
      <TableCell className="px-2 text-right text-sm font-medium tabular-nums text-foreground">
        {hideValues ? maskValue() : formatCurrency(current, holding.currency, { showSymbol: false })}
      </TableCell>
      <TableCell className={`px-2 text-right text-sm font-medium tabular-nums ${tone(realized)}`}>
        {hideValues
          ? maskValue()
          : `${sign(realized)}${formatCurrency(Math.abs(realized), holding.currency, { showSymbol: false })}`}
      </TableCell>
      <TableCell className={`px-2 text-right text-sm font-medium tabular-nums ${tone(percent)}`}>
        {hideValues ? (
          maskValue()
        ) : (
          <span className="inline-flex items-center justify-end gap-0.5">
            {percent > 0 ? (
              <ArrowUpRight className="size-3.5" aria-hidden />
            ) : percent < 0 ? (
              <ArrowDownRight className="size-3.5" aria-hidden />
            ) : null}
            {sign(percent)}
            {Math.abs(percent).toFixed(2)}%
          </span>
        )}
      </TableCell>
      <TableCell className="px-2 text-center">
        <Button
          variant="ghost"
          size="icon"
          className="size-8 cursor-pointer"
          onClick={() => toggleExpand(holding.id)}
          aria-label={
            isExpanded
              ? `Hide details for ${holding.name}`
              : `Show details for ${holding.name}`
          }
          aria-expanded={isExpanded}
        >
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-200",
              isExpanded && "rotate-180",
            )}
            aria-hidden
          />
        </Button>
      </TableCell>
      <TableCell className="px-2 text-center">
        <HoldingActionComponent holding={holding} onEdit={onEdit} />
      </TableCell>
    </TableRow>
  );

  const expandedRow = isExpanded ? (
    <HoldingExpandedRow holding={holding} hideValues={hideValues} />
  ) : null;

  return (
    <>
      {mainRow}
      {expandedRow}
    </>
  );
}
