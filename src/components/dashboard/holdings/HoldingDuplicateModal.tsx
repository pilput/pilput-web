"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { AlertTriangle, ArrowRight, Copy, Loader2 } from "lucide-react";

interface HoldingDuplicateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDuplicate: (data: {
    fromMonth: number;
    fromYear: number;
    toMonth: number;
    toYear: number;
    overwrite: boolean;
  }) => Promise<void>;
}

type HoldingDuplicateFormData = {
  fromMonth: string;
  fromYear: string;
  toMonth: string;
  toYear: string;
  overwrite: boolean;
};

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

const getDefaultFormData = (): HoldingDuplicateFormData => {
  const now = new Date();
  const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  return {
    fromMonth: (prevMonth.getMonth() + 1).toString(),
    fromYear: prevMonth.getFullYear().toString(),
    toMonth: (now.getMonth() + 1).toString(),
    toYear: now.getFullYear().toString(),
    overwrite: false,
  };
};

function HoldingDuplicateModalForm({
  onDuplicate,
  onCancel,
}: {
  onDuplicate: HoldingDuplicateModalProps["onDuplicate"];
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<HoldingDuplicateFormData>(() =>
    getDefaultFormData()
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSamePeriod =
    formData.fromMonth === formData.toMonth && formData.fromYear === formData.toYear;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isSamePeriod) return;
    setIsSubmitting(true);
    try {
      await onDuplicate({
        fromMonth: parseInt(formData.fromMonth, 10),
        fromYear: parseInt(formData.fromYear, 10),
        toMonth: parseInt(formData.toMonth, 10),
        toYear: parseInt(formData.toYear, 10),
        overwrite: formData.overwrite,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const periodFields = (
    prefix: "from" | "to",
    legend: string,
  ) => {
    const monthKey = `${prefix}Month` as const;
    const yearKey = `${prefix}Year` as const;
    return (
      <fieldset className="min-w-0 space-y-3">
        <legend className="mb-3 text-sm font-semibold text-foreground">{legend}</legend>
        <div className="space-y-2">
          <Label htmlFor={monthKey} className="text-xs text-muted-foreground">
            Month
          </Label>
          <Select
            value={formData[monthKey]}
            onValueChange={(val) => val !== null && setFormData({ ...formData, [monthKey]: val })}
            items={[...months.map((m) => ({ value: m.value, label: m.label }))]}
          >
            <SelectTrigger id={monthKey} className="h-10 w-full cursor-pointer">
              <SelectValue placeholder="Select month" />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value} className="cursor-pointer">
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor={yearKey} className="text-xs text-muted-foreground">
            Year
          </Label>
          <Input
            id={yearKey}
            type="number"
            inputMode="numeric"
            min="1900"
            max="2100"
            value={formData[yearKey]}
            onChange={(e) => setFormData({ ...formData, [yearKey]: e.target.value })}
            required
            className="h-10 tabular-nums"
          />
        </div>
      </fieldset>
    );
  };

  return (
    <DialogContent className="sm:max-w-[520px]">
      <DialogHeader>
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Copy className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-lg font-semibold">Duplicate holdings</DialogTitle>
            <DialogDescription className="mt-0.5 text-sm">
              Copy every holding from one month into another.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3 sm:gap-4">
          {periodFields("from", "From")}
          <ArrowRight className="mt-14 size-4 text-muted-foreground" aria-hidden />
          {periodFields("to", "To")}
        </div>

        {isSamePeriod && (
          <p role="alert" className="text-xs font-medium text-destructive">
            Choose a different target month — source and target are the same.
          </p>
        )}

        <div className="flex items-start justify-between gap-4 rounded-lg border border-border bg-muted/40 p-4">
          <div className="min-w-0 space-y-1">
            <Label htmlFor="overwrite-mode" className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <AlertTriangle className="size-4 text-chart-4" aria-hidden />
              Overwrite target month
            </Label>
            <p id="overwrite-mode-hint" className="text-xs text-muted-foreground">
              Replaces any holdings that already exist in the target month.
            </p>
          </div>
          <Switch
            id="overwrite-mode"
            checked={formData.overwrite}
            onCheckedChange={(checked) => setFormData({ ...formData, overwrite: checked })}
            aria-describedby="overwrite-mode-hint"
            className="cursor-pointer"
          />
        </div>

        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <Button
            variant="outline"
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="h-10 min-w-[100px] cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || isSamePeriod}
            className="h-10 min-w-[160px] cursor-pointer gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                Duplicating…
              </>
            ) : (
              <>
                <Copy className="size-4" aria-hidden />
                Duplicate holdings
              </>
            )}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
}

export default function HoldingDuplicateModal({
  open,
  onOpenChange,
  onDuplicate,
}: HoldingDuplicateModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open ? (
        <HoldingDuplicateModalForm
          onDuplicate={onDuplicate}
          onCancel={() => onOpenChange(false)}
        />
      ) : null}
    </Dialog>
  );
}
