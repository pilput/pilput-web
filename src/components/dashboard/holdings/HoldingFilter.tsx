"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CalendarDays, ChevronLeft, ChevronRight, Filter } from "lucide-react";
import { useMemo } from "react";

interface HoldingFilterProps {
  month: string;
  year: string;
  onMonthChange: (value: string) => void;
  onYearChange: (value: string) => void;
  onFilter: (month?: number, year?: number) => void;
}

const months = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

export default function HoldingFilter({
  month,
  year,
  onMonthChange,
  onYearChange,
  onFilter,
}: HoldingFilterProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onFilter();
  };

  const currentMonthIndex = useMemo(() => parseInt(month) - 1, [month]);
  const currentYear = useMemo(() => parseInt(year), [year]);
  const now = useMemo(() => new Date(), []);
  const isCurrentPeriod = useMemo(
    () =>
      currentMonthIndex === now.getMonth() &&
      currentYear === now.getFullYear(),
    [currentMonthIndex, currentYear, now]
  );

  const handlePreviousMonth = () => {
    let newMonth = currentMonthIndex - 1;
    let newYear = currentYear;

    if (newMonth < 0) {
      newMonth = 11;
      newYear -= 1;
    }

    onMonthChange((newMonth + 1).toString());
    onYearChange(newYear.toString());
    onFilter(newMonth + 1, newYear);
  };

  const handleNextMonth = () => {
    let newMonth = currentMonthIndex + 1;
    let newYear = currentYear;

    if (newMonth > 11) {
      newMonth = 0;
      newYear += 1;
    }

    onMonthChange((newMonth + 1).toString());
    onYearChange(newYear.toString());
    onFilter(newMonth + 1, newYear);
  };

  const handleMonthChange = (value: string) => {
    onMonthChange(value);
  };

  const handleYearChange = (value: string) => {
    onYearChange(value);
  };

  const handleCurrentMonth = () => {
    const newMonth = now.getMonth() + 1;
    const newYear = now.getFullYear();
    onMonthChange(newMonth.toString());
    onYearChange(newYear.toString());
    onFilter(newMonth, newYear);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col flex-wrap items-stretch gap-3 sm:flex-row sm:items-center"
      aria-label="Filter by period"
    >
      {/* Period selector */}
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handlePreviousMonth}
          className="size-10 shrink-0 cursor-pointer"
          title="Previous month"
          aria-label="Previous month"
        >
          <ChevronLeft className="size-4" aria-hidden />
        </Button>

        <div className="flex h-10 min-w-0 flex-1 items-center gap-1 rounded-md border border-input bg-background px-2 shadow-xs focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 sm:flex-initial">
          <CalendarDays className="ml-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
          <label htmlFor="filterMonth" className="sr-only">
            Month
          </label>
          <Select value={month} onValueChange={(value) => value !== null && handleMonthChange(value)} items={[...months.map((m) => ({ value: m.value, label: m.label }))]}>
            <SelectTrigger
              id="filterMonth"
              className="h-8 w-[118px] cursor-pointer border-0 bg-transparent text-sm font-medium shadow-none focus-visible:ring-0 sm:w-[130px]"
              aria-label="Month"
            >
              <SelectValue placeholder="Month" />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value} className="cursor-pointer">
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="h-4 w-px shrink-0 bg-border" aria-hidden />

          <label htmlFor="filterYear" className="sr-only">
            Year
          </label>
          <Input
            id="filterYear"
            type="number"
            min="1900"
            max="2100"
            inputMode="numeric"
            value={year}
            onChange={(e) => handleYearChange(e.target.value)}
            className="h-8 w-20 shrink-0 border-0 bg-transparent px-1 text-center text-sm font-medium tabular-nums shadow-none focus-visible:ring-0"
            placeholder="Year"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handleNextMonth}
          className="size-10 shrink-0 cursor-pointer"
          title="Next month"
          aria-label="Next month"
        >
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>

      {/* Actions */}
      <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
        <Button
          type="button"
          variant="ghost"
          className="h-10 flex-1 cursor-pointer gap-1.5 px-3 text-muted-foreground hover:text-foreground sm:flex-initial"
          onClick={handleCurrentMonth}
          disabled={isCurrentPeriod}
        >
          {isCurrentPeriod ? "Current period" : "Jump to current"}
        </Button>
        <Button
          type="submit"
          className="h-10 flex-1 cursor-pointer gap-1.5 px-4 sm:flex-initial"
        >
          <Filter className="size-4" aria-hidden />
          Apply
        </Button>
      </div>
    </form>
  );
}
