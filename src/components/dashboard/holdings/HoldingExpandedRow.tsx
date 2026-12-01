import type { ReactNode } from "react";
import { TableCell, TableRow } from "@/components/ui/table";
import type { Holding } from "@/types/holding";
import { formatCurrency, formatUnits } from "@/lib/utils";

interface HoldingExpandedRowProps {
  holding: Holding;
  hideValues?: boolean;
}

function NotSet() {
  return <span className="text-muted-foreground">Not set</span>;
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-medium tabular-nums text-foreground">{children}</dd>
    </div>
  );
}

export default function HoldingExpandedRow({ holding, hideValues = false }: HoldingExpandedRowProps) {
  const maskValue = () => "••••••";

  return (
    <TableRow key={`${holding.id}-expanded`} className="bg-muted/30 hover:bg-muted/30">
      <TableCell colSpan={10} className="p-0">
        <div className="border-t border-border px-4 py-4 sm:px-6">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-5">
            <Detail label="Symbol">
              {holding.symbol ? (
                <span className="font-mono uppercase">{holding.symbol}</span>
              ) : (
                <NotSet />
              )}
            </Detail>
            <Detail label="Currency">{holding.currency}</Detail>
            <Detail label="Units">
              {hideValues ? maskValue() : holding.units ? formatUnits(holding.units) : <NotSet />}
            </Detail>
            <Detail label="Avg buy price">
              {hideValues
                ? maskValue()
                : holding.avg_buy_price
                  ? formatCurrency(holding.avg_buy_price, holding.currency, { showSymbol: false })
                  : <NotSet />}
            </Detail>
            <Detail label="Current price">
              {hideValues
                ? maskValue()
                : holding.current_price
                  ? formatCurrency(holding.current_price, holding.currency, { showSymbol: false })
                  : <NotSet />}
            </Detail>
          </dl>

          {holding.notes && (
            <div className="mt-4 border-t border-border pt-4">
              <p className="mb-1 text-xs text-muted-foreground">Notes</p>
              <p className="max-w-prose whitespace-pre-line text-sm leading-relaxed text-foreground">
                {holding.notes}
              </p>
            </div>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
