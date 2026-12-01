import { cn } from "cn";

export const MASK = "••••••";

/** Text color for a gain/loss value. Always pair with a sign or arrow — never color alone. */
export function gainTone(value: number, className?: string) {
  return cn(
    value > 0
      ? "text-emerald-700 dark:text-emerald-400"
      : value < 0
        ? "text-destructive"
        : "text-muted-foreground",
    className,
  );
}

/** "+12.3%" / "−4.0%" with a real minus sign. */
export function signedPercent(value: number, digits = 1) {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${Math.abs(value).toFixed(digits)}%`;
}

export function signPrefix(value: number) {
  return value > 0 ? "+" : value < 0 ? "−" : "";
}
