import { useCallback, useEffect, useState } from "react";
import { apiClient } from "@/utils/fetch";
import { getToken } from "@/utils/Auth";
import type { CompareMonthsRequest, ComparisonSummary } from "@/types/holding-comparison";

export function previousMonthOf(month: number, year: number) {
  return month === 1 ? { month: 12, year: year - 1 } : { month: month - 1, year };
}

/** Compares the given month with the month before it (`/api/holdings/compare`). */
export function useMonthComparison(month: number, year: number) {
  const [data, setData] = useState<ComparisonSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [requestKey, setRequestKey] = useState(0);

  // Reset to a loading state during render when the target month changes (no effect cascade).
  const [prev, setPrev] = useState({ month, year, requestKey });
  if (prev.month !== month || prev.year !== year || prev.requestKey !== requestKey) {
    setPrev({ month, year, requestKey });
    setIsLoading(true);
    setError(null);
  }

  useEffect(() => {
    let cancelled = false;
    const from = previousMonthOf(month, year);
    const params: CompareMonthsRequest = {
      fromMonth: from.month,
      fromYear: from.year,
      toMonth: month,
      toYear: year,
    };

    apiClient
      .get<{ success: boolean; data: ComparisonSummary; message: string }>("/api/holdings/compare", {
        params: params as Record<string, unknown>,
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      .then((response) => {
        if (cancelled) return;
        if (response.data.success) {
          setData(response.data.data);
        } else {
          setData(null);
          setError(response.data.message || "Failed to load the comparison");
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setData(null);
        setError(err instanceof Error ? err.message : "An error occurred");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [month, year, requestKey]);

  const retry = useCallback(() => setRequestKey((k) => k + 1), []);

  return { data, error, isLoading, retry };
}
