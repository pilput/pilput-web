import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DateRangeFilterProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  onReset: () => void;
}

/** Compact date-range toolbar shown in the Reports page header. */
export function DateRangeFilter({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  onReset,
}: DateRangeFilterProps) {
  return (
    <fieldset className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-end">
      <legend className="sr-only">Report date range</legend>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="report-start-date" className="text-xs text-muted-foreground">
            From
          </Label>
          <Input
            id="report-start-date"
            type="date"
            className="h-10 cursor-pointer sm:w-[160px]"
            value={startDate}
            max={endDate}
            onChange={(e) => e.target.value && onStartDateChange(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="report-end-date" className="text-xs text-muted-foreground">
            To
          </Label>
          <Input
            id="report-end-date"
            type="date"
            className="h-10 cursor-pointer sm:w-[160px]"
            value={endDate}
            min={startDate}
            onChange={(e) => e.target.value && onEndDateChange(e.target.value)}
          />
        </div>
      </div>
      <Button variant="outline" onClick={onReset} className="h-10 shrink-0 cursor-pointer">
        <RotateCcw className="size-4" aria-hidden />
        Last 30 days
      </Button>
    </fieldset>
  );
}
