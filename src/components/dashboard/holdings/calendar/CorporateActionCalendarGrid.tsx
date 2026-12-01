"use client";

import { useMemo, useRef, type KeyboardEvent } from "react";
import {
  addDays,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameMonth,
  isToday,
  parseISO,
} from "date-fns";
import { Coins, TicketPercent, Users } from "lucide-react";
import { cn } from "cn";
import type { CorporateActionItem } from "@/types/corporate-action";
import { ACTION_TONE } from "./ActionRow";

const WEEKDAYS = [
  { short: "Sun", long: "Sunday" },
  { short: "Mon", long: "Monday" },
  { short: "Tue", long: "Tuesday" },
  { short: "Wed", long: "Wednesday" },
  { short: "Thu", long: "Thursday" },
  { short: "Fri", long: "Friday" },
  { short: "Sat", long: "Saturday" },
];

const KEY_OFFSETS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

interface CorporateActionCalendarGridProps {
  /** 1-12 */
  month: number;
  year: number;
  actionsByDate: Record<string, CorporateActionItem[]>;
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  /** Today's "yyyy-MM-dd" from the caller, so server and client agree. Falls back to the local clock. */
  today?: string;
}

export default function CorporateActionCalendarGrid({
  month,
  year,
  actionsByDate,
  selectedDate,
  onSelectDate,
  today,
}: CorporateActionCalendarGridProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const monthDate = useMemo(() => new Date(year, month - 1, 1), [year, month]);

  const days = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(monthDate));
    const gridEnd = endOfWeek(endOfMonth(monthDate));
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [monthDate]);

  const dayKeys = useMemo(() => days.map((d) => format(d, "yyyy-MM-dd")), [days]);

  // Roving tabindex: one tab stop for the whole grid, arrows move between days.
  const focusKey =
    selectedDate && dayKeys.includes(selectedDate)
      ? selectedDate
      : today && dayKeys.includes(today)
        ? today
        : format(monthDate, "yyyy-MM-dd");

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    const current = target.dataset.date;
    if (!current) return;

    let next: string | null = null;
    if (event.key in KEY_OFFSETS) {
      next = format(addDays(parseISO(current), KEY_OFFSETS[event.key]), "yyyy-MM-dd");
    } else if (event.key === "Home" || event.key === "End") {
      const index = dayKeys.indexOf(current);
      const rowStart = index - (index % 7);
      next = dayKeys[event.key === "Home" ? rowStart : rowStart + 6] ?? null;
    }
    if (!next || !dayKeys.includes(next)) return;

    event.preventDefault();
    onSelectDate(next);
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus();
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
      <div className="grid grid-cols-7 border-b border-border bg-muted/40" aria-hidden>
        {WEEKDAYS.map((day) => (
          <div
            key={day.short}
            className="px-1 py-2 text-center text-xs font-medium text-muted-foreground"
          >
            <span className="sm:hidden">{day.short[0]}</span>
            <span className="hidden sm:inline">{day.short}</span>
          </div>
        ))}
      </div>
      <div
        ref={gridRef}
        className="grid grid-cols-7"
        role="group"
        aria-label={`${format(monthDate, "MMMM yyyy")}. Use arrow keys to move between days.`}
        onKeyDown={handleKeyDown}
      >
        {days.map((day, index) => {
          const dateKey = dayKeys[index];
          const dayActions = actionsByDate[dateKey] ?? [];
          const dividendCount = dayActions.filter((a) => a.type === "dividend").length;
          const rupsCount = dayActions.filter((a) => a.type === "rups").length;
          const rightIssueCount = dayActions.filter((a) => a.type === "right_issue").length;
          const inMonth = isSameMonth(day, monthDate);
          const selected = selectedDate === dateKey;
          const isTodayCell = today ? today === dateKey : isToday(day);

          const parts = [format(day, "EEEE, d MMMM yyyy")];
          if (isTodayCell) parts.push("today");
          if (dividendCount) parts.push(`${dividendCount} dividend${dividendCount === 1 ? "" : "s"}`);
          if (rupsCount) parts.push(`${rupsCount} RUPS`);
          if (rightIssueCount) parts.push(`${rightIssueCount} right issue${rightIssueCount === 1 ? "" : "s"}`);
          if (!dayActions.length) parts.push("no events");

          return (
            <button
              key={dateKey}
              type="button"
              data-date={dateKey}
              tabIndex={dateKey === focusKey ? 0 : -1}
              onClick={() => onSelectDate(dateKey)}
              aria-pressed={selected}
              aria-current={isTodayCell ? "date" : undefined}
              aria-label={parts.join(", ")}
              className={cn(
                "relative flex min-h-[64px] cursor-pointer flex-col items-start gap-1 border-b border-r border-border p-1 text-left transition-colors duration-150 sm:min-h-[88px] sm:p-2 [&:nth-child(7n)]:border-r-0",
                "hover:bg-muted/60 focus-visible:z-10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50",
                !inMonth && "bg-muted/30 text-muted-foreground",
                selected && "bg-primary/10 ring-2 ring-inset ring-primary hover:bg-primary/15",
              )}
            >
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full text-xs font-semibold tabular-nums sm:size-7 sm:text-sm",
                  isTodayCell && "bg-primary text-primary-foreground",
                  !isTodayCell && inMonth && "text-foreground",
                )}
                aria-hidden
              >
                {format(day, "d")}
              </span>

              {dayActions.length > 0 && (
                <span className="flex flex-wrap gap-0.5 sm:gap-1" aria-hidden>
                  {dividendCount > 0 && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums sm:text-xs",
                        ACTION_TONE.dividend,
                      )}
                    >
                      <Coins className="size-3" />
                      {dividendCount}
                    </span>
                  )}
                  {rupsCount > 0 && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums sm:text-xs",
                        ACTION_TONE.rups,
                      )}
                    >
                      <Users className="size-3" />
                      {rupsCount}
                    </span>
                  )}
                  {rightIssueCount > 0 && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold tabular-nums sm:text-xs",
                        ACTION_TONE.right_issue,
                      )}
                    >
                      <TicketPercent className="size-3" />
                      {rightIssueCount}
                    </span>
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
