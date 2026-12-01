"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { holdingFormSchema } from "@/lib/validation";
import HoldingHeader from "@/components/dashboard/holdings/HoldingHeader";
import HoldingFormModal from "@/components/dashboard/holdings/HoldingFormModal";
import HoldingTable from "@/components/dashboard/holdings/HoldingTable";
import HoldingDuplicateModal from "@/components/dashboard/holdings/HoldingDuplicateModal";
import HoldingFilter from "@/components/dashboard/holdings/HoldingFilter";
import HoldingSummaryCards from "@/components/dashboard/holdings/HoldingSummaryCards";
import { useHoldingsStore } from "@/stores/holdingsStore";
import type { Holding } from "@/types/holding";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Plus,
  Copy,
  Eye,
  EyeOff,
  Download,
  MoreHorizontal,
  RefreshCw,
  Wallet,
} from "lucide-react";

const DEFAULT_CURRENCY = "IDR";

type HeaderActionsProps = {
  hideValues: boolean;
  onToggleHide: () => void;
  onOpenDuplicate: () => void;
  onOpenAdd: () => void;
  onExportCsv: () => void;
  canExport: boolean;
  onSyncPrices: () => void;
  isSyncing: boolean;
};

const HeaderActions = ({
  hideValues,
  onToggleHide,
  onOpenDuplicate,
  onOpenAdd,
  onExportCsv,
  canExport,
  onSyncPrices,
  isSyncing,
}: HeaderActionsProps) => {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        className="h-10 cursor-pointer gap-1.5"
        onClick={onSyncPrices}
        disabled={isSyncing}
        title="Fetch latest prices for holdings with symbols (current calendar month)"
        aria-label={isSyncing ? "Syncing prices" : "Sync latest prices"}
      >
        <RefreshCw
          className={`size-4 ${isSyncing ? "motion-safe:animate-spin" : ""}`}
          aria-hidden
        />
        <span className="hidden md:inline">{isSyncing ? "Syncing…" : "Sync prices"}</span>
      </Button>
      <Button
        variant="outline"
        className="h-10 cursor-pointer gap-1.5"
        onClick={onToggleHide}
        aria-pressed={hideValues}
      >
        {hideValues ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        <span className="hidden md:inline">{hideValues ? "Show values" : "Hide values"}</span>
        <span className="sr-only md:hidden">{hideValues ? "Show values" : "Hide values"}</span>
      </Button>
      {/* Less frequent actions live in an overflow menu to keep the header to one row. */}
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="icon"
              className="size-10 shrink-0 cursor-pointer"
              aria-label="More holdings actions"
            >
              <MoreHorizontal className="size-4" aria-hidden />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onClick={onOpenDuplicate} className="cursor-pointer">
            <Copy className="size-4" aria-hidden />
            Duplicate to another month
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onExportCsv} disabled={!canExport} className="cursor-pointer">
            <Download className="size-4" aria-hidden />
            {canExport ? "Export to CSV" : "Nothing to export"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button className="h-10 cursor-pointer gap-1.5" onClick={onOpenAdd}>
        <Plus className="size-4" aria-hidden />
        Add holding
      </Button>
    </div>
  );
};

// "Hide values" preference lives in localStorage; read it via useSyncExternalStore so SSR and
// hydration agree (server snapshot = shown) and other tabs/pages stay in sync.
const HIDE_VALUES_KEY = "hideHoldingValues";
const HIDE_VALUES_EVENT = "hide-holding-values-change";

function subscribeHideValues(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(HIDE_VALUES_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(HIDE_VALUES_EVENT, callback);
  };
}

function readHideValues() {
  return localStorage.getItem(HIDE_VALUES_KEY) === "true";
}

function writeHideValues(value: boolean) {
  localStorage.setItem(HIDE_VALUES_KEY, value.toString());
  window.dispatchEvent(new Event(HIDE_VALUES_EVENT));
}

type HoldingFormErrors = Partial<Record<string, string>>;

export default function HoldingsPage() {
  const {
    holdings,
    holdingTypes,
    summary,
    isLoading,
    isSyncing,
    expandedRows,
    fetchHoldings,
    fetchHoldingTypes,
    syncHoldings,
    toggleExpand,
    duplicateHoldings,
    selectedMonth,
    selectedYear,
  } = useHoldingsStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHolding, setEditingHolding] = useState<Holding | null>(null);
  
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [filterMonth, setFilterMonth] = useState(
    (new Date().getMonth() + 1).toString()
  );
  const [filterYear, setFilterYear] = useState(
    new Date().getFullYear().toString()
  );
  const hideValues = useSyncExternalStore(subscribeHideValues, readHideValues, () => false);
  const [formErrors, setFormErrors] = useState<HoldingFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState(() => ({
    name: "",
    symbol: "",
    platform: "",
    holding_type_id: "",
    currency: DEFAULT_CURRENCY,
    invested_amount: "",
    current_value: "",
    units: "",
    avg_buy_price: "",
    current_price: "",
    month: filterMonth,
    year: filterYear,
    notes: "",
  }));

  useEffect(() => {
    fetchHoldings();
    fetchHoldingTypes();
  }, [fetchHoldings, fetchHoldingTypes]);

  const openAddModal = useCallback(() => {
    setEditingHolding(null);
    setFormData({
      name: "",
      symbol: "",
      platform: "",
      holding_type_id: "",
      currency: DEFAULT_CURRENCY,
      invested_amount: "",
      current_value: "",
      units: "",
      avg_buy_price: "",
      current_price: "",
      month: filterMonth,
      year: filterYear,
      notes: "",
    });
    setFormErrors({});
    setModalOpen(true);
  }, [filterMonth, filterYear]);

  const openDuplicateModal = useCallback(() => {
    setDuplicateOpen(true);
  }, []);

  const openEditModal = useCallback((holding: Holding) => {
    // Check if this is a duplicate (id = 0) - treat as new holding
    const isDuplicate = holding.id === 0;
    setEditingHolding(isDuplicate ? null : holding);
    setFormData({
      name: holding.name,
      symbol: holding.symbol || "",
      platform: holding.platform,
      holding_type_id: holding.holding_type_id.toString(),
      currency: holding.currency,
      invested_amount: holding.invested_amount,
      current_value: holding.current_value,
      units: holding.units || "",
      avg_buy_price: holding.avg_buy_price || "",
      current_price: holding.current_price || "",
      month: holding.month.toString(),
      year: holding.year.toString(),
      notes: holding.notes || "",
    });
    setFormErrors({});
    setModalOpen(true);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (isSubmitting) return;

    const result = holdingFormSchema.safeParse(formData);
    if (!result.success) {
      const firstError = result.error.issues[0];
      const nextErrors: HoldingFormErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setFormErrors(nextErrors);
      toast.error(firstError?.message ?? "Please fill in all required fields");
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name,
        symbol: formData.symbol?.trim() || null,
        platform: formData.platform,
        holding_type_id: parseInt(formData.holding_type_id, 10),
        currency: formData.currency,
        invested_amount: formData.invested_amount,
        current_value: formData.current_value,
        units: formData.units?.trim() || null,
        avg_buy_price: formData.avg_buy_price?.trim() || null,
        current_price: formData.current_price?.trim() || null,
        month: parseInt(formData.month, 10),
        year: parseInt(formData.year, 10),
        notes: formData.notes?.trim() || null,
      };

      if (editingHolding) {
        await useHoldingsStore
          .getState()
          .updateHolding(editingHolding.id, payload);
      } else {
        await useHoldingsStore.getState().addHolding(payload);
      }

      setModalOpen(false);
    } catch (error) {
      // Error handling is done in the store
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDuplicateSubmit(data: {
    fromMonth: number;
    fromYear: number;
    toMonth: number;
    toYear: number;
    overwrite: boolean;
  }) {
    try {
      await duplicateHoldings(data);
      setDuplicateOpen(false);
    } catch (error) {
      // Error handling is done in the store
    }
  }

  const handleFilter = useCallback(
    async (monthOverride?: number, yearOverride?: number) => {
      const month = monthOverride ?? parseInt(filterMonth, 10);
      const year = yearOverride ?? parseInt(filterYear, 10);
      await fetchHoldings({ month, year });
    },
    [fetchHoldings, filterMonth, filterYear]
  );

  const handleSyncPrices = useCallback(async () => {
    try {
      await syncHoldings();
    } catch {
      // Toasts handled in store
    }
  }, [syncHoldings]);

  const handleResetPeriod = useCallback(async () => {
    const now = new Date();
    const month = (now.getMonth() + 1).toString();
    const year = now.getFullYear().toString();
    setFilterMonth(month);
    setFilterYear(year);
    await fetchHoldings({
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    });
  }, [fetchHoldings]);

  // Use the period that was actually fetched (store), not the picker's unapplied value.
  const filteredHoldings = useMemo(
    () =>
      holdings.filter(
        (holding) => holding.month === selectedMonth && holding.year === selectedYear,
      ),
    [holdings, selectedMonth, selectedYear],
  );

  const handleExportCsv = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }

    const escapeCsv = (value: string) => {
      if (value.includes('"') || value.includes(",") || value.includes("\n")) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    const rows = [
      [
        "id",
        "name",
        "symbol",
        "platform",
        "holding_type",
        "currency",
        "invested_amount",
        "current_value",
        "gain_amount",
        "gain_percent",
        "units",
        "avg_buy_price",
        "current_price",
        "month",
        "year",
        "notes",
        "last_updated",
      ],
      ...filteredHoldings.map((holding) => [
        holding.id.toString(),
        holding.name,
        holding.symbol ?? "",
        holding.platform,
        holding.holding_type?.name ?? "",
        holding.currency,
        holding.invested_amount,
        holding.current_value,
        holding.gain_amount ?? "",
        holding.gain_percent ?? "",
        holding.units ?? "",
        holding.avg_buy_price ?? "",
        holding.current_price ?? "",
        holding.month.toString(),
        holding.year.toString(),
        holding.notes ?? "",
        holding.last_updated ?? "",
      ]),
    ];

    const csv = rows.map((row) => row.map((cell) => escapeCsv(String(cell))).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    const paddedMonth = String(selectedMonth).padStart(2, "0");
    link.href = url;
    link.download = `holdings-${selectedYear}-${paddedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [selectedMonth, selectedYear, filteredHoldings]);

  const holdingCount = filteredHoldings.length;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {/* Page header */}
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <HoldingHeader month={selectedMonth} year={selectedYear} />
        <HeaderActions
          hideValues={hideValues}
          onToggleHide={() => writeHideValues(!hideValues)}
          onOpenDuplicate={openDuplicateModal}
          onOpenAdd={openAddModal}
          onExportCsv={handleExportCsv}
          canExport={!isLoading && holdingCount > 0}
          onSyncPrices={handleSyncPrices}
          isSyncing={isSyncing}
        />
      </header>

      {/* Period filter */}
      <section
        aria-label="Reporting period"
        className="rounded-xl border border-border bg-card p-3 shadow-xs sm:px-4"
      >
        <HoldingFilter
          month={filterMonth}
          year={filterYear}
          onMonthChange={setFilterMonth}
          onYearChange={setFilterYear}
          onFilter={handleFilter}
        />
      </section>

      {/* Portfolio summary */}
      <section aria-labelledby="holdings-summary-heading">
        <h2 id="holdings-summary-heading" className="sr-only">
          Portfolio summary
        </h2>
        <HoldingSummaryCards
          holdings={holdings}
          summary={summary}
          isLoading={isLoading}
          hideValues={hideValues}
        />
      </section>

      {/* Holdings table */}
      <Card className="gap-0 rounded-xl py-0">
        <CardHeader className="border-b border-border py-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Wallet className="size-4 text-primary" aria-hidden />
            Holdings inventory
          </CardTitle>
          <CardDescription className="text-sm">
            {isLoading
              ? "Loading holdings…"
              : holdingCount === 0
                ? "No holdings for this period yet."
                : `${holdingCount} holding${holdingCount === 1 ? "" : "s"} tracked for this period.`}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <HoldingTable
            holdings={holdings}
            isLoading={isLoading}
            expandedRows={expandedRows}
            toggleExpand={toggleExpand}
            onEdit={openEditModal}
            hideValues={hideValues}
            onAdd={openAddModal}
            onResetFilter={handleResetPeriod}
          />
        </CardContent>
      </Card>

      <HoldingFormModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        editingHolding={editingHolding}
        formData={formData}
        setFormData={setFormData}
        holdingTypes={holdingTypes}
        onSubmit={handleSubmit}
        errors={formErrors}
        onClearError={(field) =>
          setFormErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
          })
        }
        isSubmitting={isSubmitting}
      />

      <HoldingDuplicateModal
        open={duplicateOpen}
        onOpenChange={setDuplicateOpen}
        onDuplicate={handleDuplicateSubmit}
      />
    </div>
  );
}
