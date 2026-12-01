import { format, parseISO } from "date-fns";
import { Coins, TicketPercent, Users } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { cn } from "cn";
import type { CorporateActionItem } from "@/types/corporate-action";

/** "yyyy-MM-dd" → "d MMM yyyy", parsed as a local date (new Date() would shift it in negative UTC offsets). */
export function formatActionDate(value: string) {
  return format(parseISO(value), "d MMM yyyy");
}

export const ACTION_TONE = {
  dividend: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  rups: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
  right_issue: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
} as const;

export const ACTION_ICON = {
  dividend: Coins,
  rups: Users,
  right_issue: TicketPercent,
} as const;

const ACTION_DATE_LABEL = {
  dividend: "Dividend ex-date",
  rups: "RUPS",
  right_issue: "Right issue ex-date",
} as const;

export function ActionTypeIcon({ type, className }: { type: CorporateActionItem["type"]; className?: string }) {
  const Icon = ACTION_ICON[type];
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", ACTION_TONE[type], className)}>
      <Icon className="size-4" aria-hidden />
    </span>
  );
}

/** Compact list row used by the "my holdings" and "upcoming" widgets. */
export function ActionRow({
  action,
  showPayDate = false,
  muted = false,
}: {
  action: CorporateActionItem;
  showPayDate?: boolean;
  muted?: boolean;
}) {
  const isDividend = action.type === "dividend";
  const isRightIssue = action.type === "right_issue";
  return (
    <li className={cn("flex items-center justify-between gap-3 px-2 py-2.5", muted && "opacity-75")}>
      <div className="flex min-w-0 items-center gap-3">
        <ActionTypeIcon type={action.type} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">
            {action.symbol}{" "}
            <span className="font-normal text-muted-foreground">· {action.name}</span>
          </p>
          <p className="truncate text-xs text-muted-foreground">
            <span className="font-medium">{ACTION_DATE_LABEL[action.type]}</span> ·{" "}
            <time dateTime={action.date}>{formatActionDate(action.date)}</time>
            {showPayDate && isDividend && action.pay_date && (
              <>
                {" "}· Pay <time dateTime={action.pay_date}>{formatActionDate(action.pay_date)}</time>
              </>
            )}
          </p>
        </div>
      </div>
      <div className="shrink-0 text-right">
        {action.type !== "rups" && action.amount != null ? (
          <span className="text-sm font-semibold tabular-nums text-foreground">
            {formatCurrency(action.amount, action.currency)}
            {isRightIssue ? (
              <span className="block text-xs font-normal text-muted-foreground">Exercise price</span>
            ) : (
              <span className="sr-only"> per share</span>
            )}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">{action.type === "rups" ? "Meeting" : "—"}</span>
        )}
      </div>
    </li>
  );
}

export function ActionListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <ul className="divide-y divide-border" aria-busy>
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="flex items-center gap-3 px-2 py-2.5">
          <span className="size-8 shrink-0 animate-pulse rounded-lg bg-muted" />
          <span className="flex-1 space-y-1.5">
            <span className="block h-4 w-2/3 animate-pulse rounded bg-muted" />
            <span className="block h-3 w-1/3 animate-pulse rounded bg-muted" />
          </span>
          <span className="h-4 w-14 animate-pulse rounded bg-muted" />
        </li>
      ))}
    </ul>
  );
}
