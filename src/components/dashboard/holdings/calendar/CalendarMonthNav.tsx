"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CalendarMonthNavProps {
  label: string;
  isCurrentMonth: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

export default function CalendarMonthNav({
  label,
  isCurrentMonth,
  onPrev,
  onNext,
  onToday,
}: CalendarMonthNavProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-1 sm:gap-2">
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          className="cursor-pointer"
          onClick={onPrev}
          aria-label="Previous month"
        >
          <ChevronLeft className="size-4" aria-hidden />
        </Button>
        <h2
          className="min-w-[10ch] text-center text-base font-semibold tracking-tight tabular-nums sm:text-lg"
          aria-live="polite"
        >
          {label}
        </h2>
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          className="cursor-pointer"
          onClick={onNext}
          aria-label="Next month"
        >
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
      <Button
        type="button"
        variant="outline"
        className="h-10 cursor-pointer px-4"
        onClick={onToday}
        disabled={isCurrentMonth}
      >
        Today
      </Button>
    </div>
  );
}
