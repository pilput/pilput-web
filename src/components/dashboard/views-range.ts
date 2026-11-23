export type ViewsRange = "7d" | "30d" | "90d";

export const RANGE_DAYS: Record<ViewsRange, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
};

export const RANGE_OPTIONS: { value: ViewsRange; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];
