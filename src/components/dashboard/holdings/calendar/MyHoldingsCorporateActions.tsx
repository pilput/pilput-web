"use client";

import { useEffect, useMemo, useState } from "react";
import { format, addMonths, subMonths } from "date-fns";
import { AlertCircle, Briefcase, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { CorporateActionItem } from "@/types/corporate-action";
import type { Holding } from "@/types/holding";
import { fetchCorporateActionsMonth, normalizeSymbol } from "./fetchCorporateActions";
import { ActionListSkeleton, ActionRow } from "./ActionRow";

const MONTHS_BACK = 2;
const MONTHS_AHEAD = 1;

interface MyHoldingsCorporateActionsProps {
  holdings: Holding[];
}

export default function MyHoldingsCorporateActions({ holdings }: MyHoldingsCorporateActionsProps) {
  const [actions, setActions] = useState<CorporateActionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const ownedSymbols = useMemo(() => {
    const set = new Set<string>();
    for (const h of holdings) {
      if (h.symbol) set.add(normalizeSymbol(h.symbol));
    }
    return set;
  }, [holdings]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setHasError(false);
      try {
        const now = new Date();
        const months = Array.from(
          { length: MONTHS_BACK + MONTHS_AHEAD + 1 },
          (_, i) => addMonths(subMonths(now, MONTHS_BACK), i),
        );
        const results = await Promise.all(
          months.map((d) => fetchCorporateActionsMonth(d.getMonth() + 1, d.getFullYear())),
        );
        if (cancelled) return;

        const from = format(subMonths(now, MONTHS_BACK), "yyyy-MM-dd");
        const to = format(addMonths(now, MONTHS_AHEAD), "yyyy-MM-dd");
        setActions(results.flat().filter((a) => a.date >= from && a.date <= to));
      } catch {
        if (!cancelled) {
          setActions([]);
          setHasError(true);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const today = format(new Date(), "yyyy-MM-dd");

  const { upcoming, past } = useMemo(() => {
    const owned = actions.filter((a) => ownedSymbols.has(normalizeSymbol(a.symbol)));
    return {
      upcoming: owned.filter((a) => a.date >= today).sort((a, b) => a.date.localeCompare(b.date)),
      past: owned.filter((a) => a.date < today).sort((a, b) => b.date.localeCompare(a.date)),
    };
  }, [actions, ownedSymbols, today]);

  const isEmpty = upcoming.length === 0 && past.length === 0;

  return (
    <Card className="h-full gap-0 rounded-xl py-0">
      <CardHeader className="border-b border-border py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Briefcase className="size-4 text-primary" aria-hidden />
          Your stocks&apos; corporate actions
        </CardTitle>
        <CardDescription className="text-sm">
          Stocks you own · last {MONTHS_BACK} months to next {MONTHS_AHEAD} month
        </CardDescription>
      </CardHeader>
      <CardContent className="px-2 py-2 sm:px-3">
        {isLoading ? (
          <ActionListSkeleton />
        ) : hasError ? (
          <div role="alert" className="flex flex-col items-center gap-2 px-4 py-6 text-center">
            <AlertCircle className="size-5 text-destructive" aria-hidden />
            <p className="text-sm text-foreground">Couldn&apos;t load corporate actions.</p>
            <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshCw className="size-3.5" aria-hidden />
              Retry
            </Button>
          </div>
        ) : ownedSymbols.size === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            None of your holdings has a stock symbol yet.
          </p>
        ) : isEmpty ? (
          <p className="px-4 py-6 text-center text-sm text-muted-foreground">
            No corporate actions for your stocks in this period.
          </p>
        ) : (
          <div className="space-y-2">
            {upcoming.length > 0 && <ActionGroup label="Upcoming" actions={upcoming} />}
            {past.length > 0 && <ActionGroup label="Past" actions={past} muted />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActionGroup({
  label,
  actions,
  muted = false,
}: {
  label: string;
  actions: CorporateActionItem[];
  muted?: boolean;
}) {
  return (
    <section>
      <h3 className="px-2 pt-2 text-xs font-medium text-muted-foreground">
        {label} · {actions.length}
      </h3>
      <ul className="divide-y divide-border">
        {actions.map((action, idx) => (
          <ActionRow
            key={`${action.symbol}-${action.type}-${action.date}-${idx}`}
            action={action}
            showPayDate
            muted={muted}
          />
        ))}
      </ul>
    </section>
  );
}
