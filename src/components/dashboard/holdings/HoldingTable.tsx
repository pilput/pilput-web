import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Holding } from "@/types/holding";
import HoldingTableRow from "./HoldingTableRow";
import HoldingTotalRow from "./HoldingTotalRow";
import { ArrowUpDown, ArrowUp, ArrowDown, Wallet } from "lucide-react";
import { getPlatformColor, getHoldingTypeColor } from "@/lib/utils";
import { cn } from "cn";

interface HoldingTableProps {
  holdings: Holding[];
  isLoading: boolean;
  expandedRows: Set<number>;
  toggleExpand: (id: number) => void;
  onEdit: (holding: Holding) => void;
  hideValues?: boolean;
  onAdd?: () => void;
  onResetFilter?: () => void;
}

type SortConfig = {
  key: string;
  direction: "asc" | "desc";
};

type FilterType = "all" | "platform" | "type";

function SortIcon({
  isActive,
  direction,
}: {
  isActive: boolean;
  direction: SortConfig["direction"];
}) {
  if (!isActive) {
    return <ArrowUpDown className="size-3.5 opacity-50" aria-hidden />;
  }

  return direction === "asc" ? (
    <ArrowUp className="size-3.5" aria-hidden />
  ) : (
    <ArrowDown className="size-3.5" aria-hidden />
  );
}

function HeaderCell({
  label,
  columnKey,
  className = "",
  align = "left",
  sortConfig,
  onSort,
}: {
  label: string;
  columnKey: string;
  className?: string;
  align?: "left" | "right";
  sortConfig: SortConfig;
  onSort: (column: string) => void;
}) {
  const isActive = sortConfig.key === columnKey;
  return (
    <TableHead
      className={cn("h-10 px-2", align === "right" && "text-right", className)}
      aria-sort={isActive ? (sortConfig.direction === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(columnKey)}
        className={cn(
          "inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 text-xs font-semibold transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
          isActive ? "text-foreground" : "text-muted-foreground",
          align === "right" && "flex-row-reverse",
        )}
      >
        {label}
        <SortIcon isActive={isActive} direction={sortConfig.direction} />
      </button>
    </TableHead>
  );
}

const pillTrigger =
  "h-8 cursor-pointer rounded-md px-3 text-xs sm:text-sm data-[active]:bg-background data-[active]:text-foreground data-[active]:shadow-xs";

export default function HoldingTable({
  holdings,
  isLoading,
  expandedRows,
  toggleExpand,
  onEdit,
  hideValues = false,
  onAdd,
  onResetFilter,
}: HoldingTableProps) {
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: "name",
    direction: "asc",
  });
  const [filterType, setFilterType] = useState<FilterType>("all");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");

  // Get unique platforms and types from holdings
  const uniquePlatforms = useMemo(() => {
    const platforms = [...new Set(holdings.map((h) => h.platform))];
    return platforms.sort((a, b) => a.localeCompare(b));
  }, [holdings]);

  const uniqueTypes = useMemo(() => {
    const types = holdings.reduce((acc, h) => {
      if (!h.holding_type) return acc;
      if (!acc.find((t) => t.id === h.holding_type!.id)) {
        acc.push({ id: h.holding_type.id, name: h.holding_type.name });
      }
      return acc;
    }, [] as { id: number; name: string }[]);
    return types.sort((a, b) => a.name.localeCompare(b.name));
  }, [holdings]);

  const handleSort = (column: string) => {
    setSortConfig((current) => ({
      key: column,
      direction:
        current.key === column && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  // Filter holdings based on selected filter
  const filteredHoldings = useMemo(() => {
    if (filterType === "platform" && selectedPlatform !== "all") {
      return holdings.filter((h) => h.platform === selectedPlatform);
    }
    if (filterType === "type" && selectedType !== "all") {
      return holdings.filter(
        (h) => h.holding_type?.id.toString() === selectedType,
      );
    }
    return holdings;
  }, [holdings, filterType, selectedPlatform, selectedType]);

  const sortedHoldings = useMemo(() => {
    const sorted = [...filteredHoldings];
    return sorted.sort((a, b) => {
      const { key, direction } = sortConfig;
      let aValue: unknown;
      let bValue: unknown;

      if (key === "holding_type") {
        aValue = a.holding_type?.name ?? "";
        bValue = b.holding_type?.name ?? "";
      } else if (key === "realized_value") {
        aValue =
          a.gain_amount != null && a.gain_amount !== ""
            ? parseFloat(a.gain_amount)
            : parseFloat(a.current_value) - parseFloat(a.invested_amount);
        bValue =
          b.gain_amount != null && b.gain_amount !== ""
            ? parseFloat(b.gain_amount)
            : parseFloat(b.current_value) - parseFloat(b.invested_amount);
      } else if (key === "realized_percent") {
        if (a.gain_percent != null && a.gain_percent !== "" && b.gain_percent != null && b.gain_percent !== "") {
          aValue = parseFloat(a.gain_percent);
          bValue = parseFloat(b.gain_percent);
        } else {
          const aInv = parseFloat(a.invested_amount);
          const bInv = parseFloat(b.invested_amount);
          aValue =
            aInv > 0 ? ((parseFloat(a.current_value) - aInv) / aInv) * 100 : 0;
          bValue =
            bInv > 0 ? ((parseFloat(b.current_value) - bInv) / bInv) * 100 : 0;
        }
      } else {
        aValue = a[key as keyof Holding];
        bValue = b[key as keyof Holding];
      }

      // Handle numeric strings for base fields
      if (key === "invested_amount" || key === "current_value") {
        aValue = parseFloat(aValue as string) || 0;
        bValue = parseFloat(bValue as string) || 0;
      }

      // Handle strings (case-insensitive)
      if (typeof aValue === "string" && typeof bValue === "string") {
        return direction === "asc"
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      // Handle numbers
      if (typeof aValue === "number" && typeof bValue === "number") {
        return direction === "asc" ? aValue - bValue : bValue - aValue;
      }

      return 0;
    });
  }, [filteredHoldings, sortConfig]);

  const handleFilterTypeChange = (value: string) => {
    setFilterType(value as FilterType);
    // Reset sub-filters when changing main filter type
    if (value === "all") {
      setSelectedPlatform("all");
      setSelectedType("all");
    }
  };

  const clearTableFilter = () => {
    setFilterType("all");
    setSelectedPlatform("all");
    setSelectedType("all");
    onResetFilter?.();
  };

  const hasTableFilter =
    filterType !== "all" ||
    selectedPlatform !== "all" ||
    selectedType !== "all";

  return (
    <div>
      {/* Table filters */}
      <div className="space-y-3 border-b border-border p-3 sm:px-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={filterType} onValueChange={handleFilterTypeChange}>
            <TabsList aria-label="Group holdings" className="h-auto flex-wrap bg-muted p-1">
              <TabsTrigger value="all" className={pillTrigger}>
                All holdings
              </TabsTrigger>
              <TabsTrigger value="platform" className={pillTrigger}>
                By platform
              </TabsTrigger>
              <TabsTrigger value="type" className={pillTrigger}>
                By type
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <p className="text-xs text-muted-foreground sm:text-sm" aria-live="polite">
            Showing{" "}
            <span className="font-medium tabular-nums text-foreground">{sortedHoldings.length}</span>
            {" "}of{" "}
            <span className="font-medium tabular-nums text-foreground">{holdings.length}</span>
            {" "}holdings
            {hasTableFilter && (
              <button
                type="button"
                onClick={() => handleFilterTypeChange("all")}
                className="ml-2 cursor-pointer rounded-md px-1.5 py-0.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Clear filter
              </button>
            )}
          </p>
        </div>

        {/* Sub-filters */}
        {filterType === "platform" && uniquePlatforms.length > 0 && (
          <Tabs value={selectedPlatform} onValueChange={setSelectedPlatform}>
            <TabsList aria-label="Filter by platform" className="h-auto w-full flex-wrap justify-start gap-2 bg-transparent p-0 sm:w-auto">
              <TabsTrigger
                value="all"
                className="h-8 cursor-pointer rounded-md border border-border bg-background px-3 text-xs data-[active]:border-primary data-[active]:bg-primary data-[active]:text-primary-foreground"
              >
                All platforms
              </TabsTrigger>
              {uniquePlatforms.map((platform) => (
                <TabsTrigger
                  key={platform}
                  value={platform}
                  className={cn(
                    "h-8 cursor-pointer rounded-md border px-3 text-xs font-medium transition-colors",
                    getPlatformColor(platform),
                    "data-[active]:ring-2 data-[active]:ring-ring data-[active]:ring-offset-1 data-[active]:ring-offset-background data-[active]:font-semibold",
                  )}
                >
                  {platform}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}

        {filterType === "type" && uniqueTypes.length > 0 && (
          <Tabs value={selectedType} onValueChange={setSelectedType}>
            <TabsList aria-label="Filter by type" className="h-auto w-full flex-wrap justify-start gap-2 bg-transparent p-0 sm:w-auto">
              <TabsTrigger
                value="all"
                className="h-8 cursor-pointer rounded-md border border-border bg-background px-3 text-xs data-[active]:border-primary data-[active]:bg-primary data-[active]:text-primary-foreground"
              >
                All types
              </TabsTrigger>
              {uniqueTypes.map((type) => (
                <TabsTrigger
                  key={type.id}
                  value={type.id.toString()}
                  className={cn(
                    "h-8 cursor-pointer rounded-md border px-3 text-xs font-medium transition-colors",
                    getHoldingTypeColor(type.name),
                    "data-[active]:ring-2 data-[active]:ring-ring data-[active]:ring-offset-1 data-[active]:ring-offset-background data-[active]:font-semibold",
                  )}
                >
                  {type.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}
      </div>

      <Table className="min-w-[960px]">
        <caption className="sr-only">
          Holdings for the selected period. Column headers are sortable.
        </caption>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead className="h-10 w-10 px-2 text-center text-xs font-semibold text-muted-foreground">
              #
            </TableHead>
            <HeaderCell label="Name" columnKey="name" className="min-w-[180px]" sortConfig={sortConfig} onSort={handleSort} />
            <HeaderCell label="Platform" columnKey="platform" sortConfig={sortConfig} onSort={handleSort} />
            <HeaderCell label="Type" columnKey="holding_type" sortConfig={sortConfig} onSort={handleSort} />
            <HeaderCell label="Invested" columnKey="invested_amount" align="right" sortConfig={sortConfig} onSort={handleSort} />
            <HeaderCell label="Current" columnKey="current_value" align="right" sortConfig={sortConfig} onSort={handleSort} />
            <HeaderCell label="P/L" columnKey="realized_value" align="right" sortConfig={sortConfig} onSort={handleSort} />
            <HeaderCell label="Return" columnKey="realized_percent" align="right" sortConfig={sortConfig} onSort={handleSort} />
            <TableHead className="h-10 w-12 px-2">
              <span className="sr-only">Details</span>
            </TableHead>
            <TableHead className="h-10 w-12 px-2">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i} className="hover:bg-transparent">
                <TableCell className="py-3"><Skeleton className="mx-auto h-4 w-5" /></TableCell>
                <TableCell className="py-3">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="mt-1.5 h-3 w-14" />
                </TableCell>
                <TableCell className="py-3"><Skeleton className="h-5 w-16 rounded-md" /></TableCell>
                <TableCell className="py-3"><Skeleton className="h-5 w-14 rounded-md" /></TableCell>
                <TableCell className="py-3"><Skeleton className="ml-auto h-4 w-24" /></TableCell>
                <TableCell className="py-3"><Skeleton className="ml-auto h-4 w-24" /></TableCell>
                <TableCell className="py-3"><Skeleton className="ml-auto h-4 w-20" /></TableCell>
                <TableCell className="py-3"><Skeleton className="ml-auto h-4 w-14" /></TableCell>
                <TableCell className="py-3"><Skeleton className="mx-auto size-8 rounded-md" /></TableCell>
                <TableCell className="py-3"><Skeleton className="mx-auto size-8 rounded-md" /></TableCell>
              </TableRow>
            ))
          ) : sortedHoldings.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={10} className="py-6 text-center">
                <EmptyState
                  icon={Wallet}
                  title={hasTableFilter ? "No holdings match this filter" : "No holdings for this period"}
                  description={
                    hasTableFilter
                      ? "Clear the filter to see all holdings for this month."
                      : "Add a holding, or duplicate last month's holdings to get started."
                  }
                  actions={[
                    ...(hasTableFilter || onResetFilter
                      ? [
                          {
                            label: hasTableFilter ? "Clear filter" : "Go to current month",
                            variant: "outline" as const,
                            onClick: clearTableFilter,
                          },
                        ]
                      : []),
                    ...(onAdd
                      ? [{ label: "Add holding", onClick: onAdd }]
                      : []),
                  ]}
                />
              </TableCell>
            </TableRow>
          ) : (
            <>
              {sortedHoldings.map((holding, index) => (
                <HoldingTableRow
                  key={holding.id.toString()}
                  holding={holding}
                  index={index + 1}
                  expandedRows={expandedRows}
                  toggleExpand={toggleExpand}
                  onEdit={onEdit}
                  hideValues={hideValues}
                />
              ))}
              <HoldingTotalRow
                holdings={sortedHoldings}
                hideValues={hideValues}
              />
            </>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
