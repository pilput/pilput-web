import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { ChevronDown, Loader2, Pencil, Plus, Save } from "lucide-react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { cn } from "cn";
import { formatThousandsForInput, parseThousandsFromInput } from "@/lib/utils";
import { HOLDING_FORM_LIMITS } from "@/lib/validation";
import type { Holding, HoldingType } from "@/types/holding";

interface HoldingFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingHolding: Holding | null;
  formData: {
    name: string;
    symbol: string;
    platform: string;
    holding_type_id: string;
    currency: string;
    invested_amount: string;
    current_value: string;
    units: string;
    avg_buy_price: string;
    current_price: string;
    month: string;
    year: string;
    notes: string;
  };
  setFormData: React.Dispatch<
    React.SetStateAction<{
      name: string;
      symbol: string;
      platform: string;
      holding_type_id: string;
      currency: string;
      invested_amount: string;
      current_value: string;
      units: string;
      avg_buy_price: string;
      current_price: string;
      month: string;
      year: string;
      notes: string;
    }>
  >;
  holdingTypes: HoldingType[];
  onSubmit: (e: React.FormEvent) => void;
  /** Field-level validation messages keyed by form field name. */
  errors?: Partial<Record<string, string>>;
  /** Called when the user edits a field that currently has an error. */
  onClearError?: (field: string) => void;
  isSubmitting?: boolean;
}

type FormField = keyof HoldingFormModalProps["formData"];

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

function RequiredMark() {
  return (
    <>
      <span className="text-destructive" aria-hidden>
        *
      </span>
      <span className="sr-only">(required)</span>
    </>
  );
}

export default function HoldingFormModal({
  open,
  onOpenChange,
  editingHolding,
  formData,
  setFormData,
  holdingTypes,
  onSubmit,
  errors = {},
  onClearError,
  isSubmitting = false,
}: HoldingFormModalProps) {
  // null = follow content (open when prices are filled in or have errors); boolean = user toggled.
  const [detailsOverride, setDetailsOverride] = useState<boolean | null>(null);
  const showFinancialDetails =
    detailsOverride ??
    Boolean(
      formData.avg_buy_price ||
        formData.current_price ||
        errors.avg_buy_price ||
        errors.current_price,
    );

  const update = (field: FormField, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) onClearError?.(field);
  };

  /** Shared a11y props for an input with an optional error message. */
  const fieldProps = (field: FormField) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });
  const platformOptions = [
    "Ajaib",
    "Stockbit",
    "Bank Jago",
    "Bank BSI",
    "Bareksa",
    "Bibit",
    "Growin",
    "Pluang",
    "Others",
  ];

  const currencyOptions = [
    "IDR",
    "USD",
    "EUR",
    "GBP",
    "JPY",
    "AUD",
    "CAD",
    "CHF",
    "CNY",
    "HKD",
  ];

  const isEditing = Boolean(editingHolding);

  return (
    <Sheet open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl lg:max-w-3xl"
      >
        <SheetHeader className="border-b border-border p-6 pb-4">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              {isEditing ? <Pencil className="size-5" aria-hidden /> : <Plus className="size-5" aria-hidden />}
            </span>
            <div className="min-w-0">
              <SheetTitle className="text-lg font-semibold">
                {isEditing ? "Edit holding" : "Add holding"}
              </SheetTitle>
              <SheetDescription className="mt-0.5 text-sm">
                {isEditing
                  ? "Update the details for this holding."
                  : "Record an investment for the selected month."}{" "}
                Fields marked <span aria-hidden>*</span>
                <span className="sr-only">as required</span> are required.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            {/* Section 1: Basic information */}
            <fieldset className="space-y-4">
              <legend className="mb-4 text-sm font-semibold text-foreground">Basic information</legend>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-2 md:col-span-1">
                  <Label htmlFor="name">
                    Name <RequiredMark />
                  </Label>
                  <Input
                    id="name"
                    placeholder="e.g., Apple Inc., Bitcoin"
                    value={formData.name}
                    maxLength={HOLDING_FORM_LIMITS.nameMax}
                    onChange={(e) => update("name", e.target.value)}
                    required
                    className="h-10"
                    {...fieldProps("name")}
                  />
                  <FieldError id="name-error" message={errors.name} />
                </div>
                <div className="col-span-2 space-y-2 md:col-span-1">
                  <Label htmlFor="platform">
                    Platform <RequiredMark />
                  </Label>
                  <Select
                    value={formData.platform}
                    onValueChange={(value) => value !== null && update("platform", value)}
                  >
                    <SelectTrigger id="platform" className="h-10 w-full cursor-pointer" {...fieldProps("platform")}>
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      {platformOptions.map((platform) => (
                        <SelectItem key={platform} value={platform} className="cursor-pointer">
                          {platform}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError id="platform-error" message={errors.platform} />
                </div>
                <div className="col-span-2 space-y-2 md:col-span-1">
                  <Label htmlFor="symbol">Symbol</Label>
                  <Input
                    id="symbol"
                    placeholder="e.g., AAPL, BTC"
                    value={formData.symbol}
                    maxLength={HOLDING_FORM_LIMITS.symbolMax}
                    onChange={(e) => update("symbol", e.target.value.toUpperCase())}
                    className="h-10 font-mono uppercase"
                    {...fieldProps("symbol")}
                  />
                  <FieldError id="symbol-error" message={errors.symbol} />
                </div>
                <div className="col-span-2 space-y-2 md:col-span-1">
                  <Label htmlFor="holding_type_id">
                    Type <RequiredMark />
                  </Label>
                  <Select
                    value={formData.holding_type_id || undefined}
                    onValueChange={(value) => value !== null && update("holding_type_id", value)}
                    items={[...holdingTypes.map((type) => ({ value: type.id.toString(), label: type.name }))]}
                  >
                    <SelectTrigger id="holding_type_id" className="h-10 w-full cursor-pointer" {...fieldProps("holding_type_id")}>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {holdingTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id.toString()} className="cursor-pointer">
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError id="holding_type_id-error" message={errors.holding_type_id} />
                </div>
                <div className="col-span-2 space-y-2 md:col-span-1">
                  <Label htmlFor="currency">
                    Currency <RequiredMark />
                  </Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value) => value !== null && update("currency", value)}
                  >
                    <SelectTrigger id="currency" className="h-10 w-full cursor-pointer" {...fieldProps("currency")}>
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      {currencyOptions.map((currency) => (
                        <SelectItem key={currency} value={currency} className="cursor-pointer">
                          {currency}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError id="currency-error" message={errors.currency} />
                </div>
                <div className="col-span-2 space-y-2 md:col-span-1">
                  <Label htmlFor="units">Units</Label>
                  <Input
                    id="units"
                    type="text"
                    inputMode="decimal"
                    placeholder="0"
                    maxLength={HOLDING_FORM_LIMITS.optionalNumericRawMax}
                    value={formData.units}
                    onChange={(e) => update("units", e.target.value)}
                    className="h-10 tabular-nums"
                    {...fieldProps("units")}
                  />
                  <FieldError id="units-error" message={errors.units} />
                </div>
                <div className="col-span-2 space-y-2 md:col-span-1">
                  <Label htmlFor="invested_amount">
                    Invested amount <RequiredMark />
                  </Label>
                  <Input
                    id="invested_amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    maxLength={HOLDING_FORM_LIMITS.moneyInputDisplayMax}
                    value={formatThousandsForInput(formData.invested_amount)}
                    onChange={(e) => update("invested_amount", parseThousandsFromInput(e.target.value))}
                    required
                    className="h-10 tabular-nums"
                    {...fieldProps("invested_amount")}
                  />
                  <FieldError id="invested_amount-error" message={errors.invested_amount} />
                </div>
                <div className="col-span-2 space-y-2 md:col-span-1">
                  <Label htmlFor="current_value">
                    Current value <RequiredMark />
                  </Label>
                  <Input
                    id="current_value"
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    maxLength={HOLDING_FORM_LIMITS.moneyInputDisplayMax}
                    value={formatThousandsForInput(formData.current_value)}
                    onChange={(e) => update("current_value", parseThousandsFromInput(e.target.value))}
                    required
                    className="h-10 tabular-nums"
                    {...fieldProps("current_value")}
                  />
                  <FieldError id="current_value-error" message={errors.current_value} />
                </div>
                <div className="col-span-2 space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Optional notes about this holding..."
                    value={formData.notes}
                    maxLength={HOLDING_FORM_LIMITS.notesMax}
                    onChange={(e) => update("notes", e.target.value)}
                    className="resize-none"
                    rows={2}
                    {...fieldProps("notes")}
                  />
                  <FieldError id="notes-error" message={errors.notes} />
                </div>
              </div>
            </fieldset>

            <Separator />

            {/* Section 2: Price details (optional) */}
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setDetailsOverride(!showFinancialDetails)}
                aria-expanded={showFinancialDetails}
                aria-controls="holding-price-details"
                className="group flex min-h-10 w-full cursor-pointer items-center justify-between rounded-md text-left focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span>
                  <span className="block text-sm font-semibold text-foreground">Price details</span>
                  <span className="block text-xs text-muted-foreground">
                    Optional — average buy price and current price per unit
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 text-muted-foreground transition-transform duration-200",
                    showFinancialDetails && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>

              <MotionConfig reducedMotion="user">
                <AnimatePresence initial={false}>
                  {showFinancialDetails && (
                    <motion.div
                      id="holding-price-details"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-2 gap-4 pt-1">
                        <div className="col-span-2 space-y-2 sm:col-span-1">
                          <Label htmlFor="avg_buy_price">Avg buy price</Label>
                          <Input
                            id="avg_buy_price"
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            maxLength={HOLDING_FORM_LIMITS.optionalNumericRawMax}
                            value={formData.avg_buy_price}
                            onChange={(e) => update("avg_buy_price", e.target.value)}
                            className="h-10 tabular-nums"
                            {...fieldProps("avg_buy_price")}
                          />
                          <FieldError id="avg_buy_price-error" message={errors.avg_buy_price} />
                        </div>
                        <div className="col-span-2 space-y-2 sm:col-span-1">
                          <Label htmlFor="current_price">Current price</Label>
                          <Input
                            id="current_price"
                            type="text"
                            inputMode="decimal"
                            placeholder="0.00"
                            maxLength={HOLDING_FORM_LIMITS.optionalNumericRawMax}
                            value={formData.current_price}
                            onChange={(e) => update("current_price", e.target.value)}
                            className="h-10 tabular-nums"
                            {...fieldProps("current_price")}
                          />
                          <FieldError id="current_price-error" message={errors.current_price} />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </MotionConfig>
            </div>

            <Separator />

            {/* Section 3: Period */}
            <fieldset className="space-y-4">
              <legend className="mb-4 text-sm font-semibold text-foreground">Reporting period</legend>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="month">
                    Month (1–12) <RequiredMark />
                  </Label>
                  <Input
                    id="month"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={12}
                    maxLength={2}
                    value={formData.month}
                    onChange={(e) => update("month", e.target.value)}
                    required
                    className="h-10 tabular-nums"
                    {...fieldProps("month")}
                  />
                  <FieldError id="month-error" message={errors.month} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">
                    Year <RequiredMark />
                  </Label>
                  <Input
                    id="year"
                    type="number"
                    inputMode="numeric"
                    min={1900}
                    max={2100}
                    maxLength={4}
                    value={formData.year}
                    onChange={(e) => update("year", e.target.value)}
                    required
                    className="h-10 tabular-nums"
                    {...fieldProps("year")}
                  />
                  <FieldError id="year-error" message={errors.year} />
                </div>
              </div>
            </fieldset>
          </div>

          {/* Sticky footer keeps the actions reachable on long forms */}
          <div className="flex justify-end gap-3 border-t border-border bg-background px-6 py-4">
            <Button
              variant="outline"
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="h-10 min-w-[100px] cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-10 min-w-[140px] cursor-pointer gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />
                  Saving…
                </>
              ) : isEditing ? (
                <>
                  <Save className="size-4" aria-hidden />
                  Save changes
                </>
              ) : (
                <>
                  <Plus className="size-4" aria-hidden />
                  Add holding
                </>
              )}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
