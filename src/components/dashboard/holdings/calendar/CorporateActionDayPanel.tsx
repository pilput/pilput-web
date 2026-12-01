"use client";

import { format, parseISO } from "date-fns";
import { CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { cn } from "cn";
import type { CorporateActionItem } from "@/types/corporate-action";
import { ACTION_TONE, ActionTypeIcon, formatActionDate } from "./ActionRow";

const ACTION_LABEL = {
  dividend: "Dividend",
  rups: "RUPS",
  right_issue: "Right issue",
} as const;

interface CorporateActionDayPanelProps {
  date: string | null;
  actions: CorporateActionItem[];
}

export default function CorporateActionDayPanel({ date, actions }: CorporateActionDayPanelProps) {
  return (
    <Card className="h-full gap-0 rounded-xl py-0" aria-live="polite">
      <CardHeader className="border-b border-border py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <CalendarDays className="size-4 text-primary" aria-hidden />
          {date ? format(parseISO(date), "EEEE, d MMMM yyyy") : "Select a date"}
        </CardTitle>
        <CardDescription className="text-sm">
          {date
            ? `${actions.length} corporate action${actions.length === 1 ? "" : "s"}`
            : "Pick a day on the calendar to see its events"}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-4 py-4">
        {!date ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No date selected.</p>
        ) : actions.length === 0 ? (
          <div className="flex flex-col items-center gap-1 rounded-lg border border-dashed border-border px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">Nothing scheduled</p>
            <p className="text-xs text-muted-foreground">No dividend, RUPS or right issue events on this date.</p>
          </div>
        ) : (
          <ul className="max-h-[480px] space-y-3 overflow-y-auto pr-1">
            {actions.map((action, idx) => {
              return (
                <li
                  key={`${action.symbol}-${action.type}-${idx}`}
                  className="rounded-lg border border-border bg-muted/30 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <ActionTypeIcon type={action.type} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{action.symbol}</p>
                        <p className="truncate text-xs text-muted-foreground">{action.name}</p>
                      </div>
                    </div>
                    <Badge variant="outline" className={cn("shrink-0 border-transparent", ACTION_TONE[action.type])}>
                      {ACTION_LABEL[action.type]}
                    </Badge>
                  </div>

                  <dl className="mt-3 space-y-1 text-sm">
                    {action.type !== "rups" && action.amount != null && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">
                          {action.type === "right_issue" ? "Exercise price" : "Amount / share"}
                        </dt>
                        <dd className="font-semibold tabular-nums">
                          {formatCurrency(action.amount, action.currency)}
                        </dd>
                      </div>
                    )}
                    {action.cum_date && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">Cum-date</dt>
                        <dd className="font-medium tabular-nums">{formatActionDate(action.cum_date)}</dd>
                      </div>
                    )}
                    {action.rec_date && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">Recording date</dt>
                        <dd className="font-medium tabular-nums">{formatActionDate(action.rec_date)}</dd>
                      </div>
                    )}
                    {action.pay_date && (
                      <div className="flex justify-between gap-2">
                        <dt className="text-muted-foreground">Pay date</dt>
                        <dd className="font-medium tabular-nums">{formatActionDate(action.pay_date)}</dd>
                      </div>
                    )}
                  </dl>
                  {action.note && (
                    <p className="mt-2 border-t border-border pt-2 text-xs leading-relaxed text-muted-foreground">
                      {action.note}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
