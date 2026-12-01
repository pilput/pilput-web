import { ArrowDownRight, ArrowUpRight, Minus, PiggyBank, Wallet, Percent } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Holding, HoldingSummaryResponse } from "@/types/holding";
import { parseDecimal } from "@/types/holding";
import { formatCurrency } from "@/lib/utils";
import { MotionConfig, motion } from "framer-motion";

interface HoldingSummaryCardsProps {
  holdings: Holding[];
  summary?: HoldingSummaryResponse | null;
  isLoading: boolean;
  hideValues?: boolean;
  primaryCurrency?: string;
}

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: "easeOut" as const },
  },
};

const GAIN_TEXT = "text-emerald-700 dark:text-emerald-400";
const LOSS_TEXT = "text-rose-700 dark:text-rose-400";

/** "+" / "−" prefix so gains and losses don't rely on color alone. */
function signOf(value: number) {
  if (value > 0) return "+";
  if (value < 0) return "\u2212";
  return "";
}

function toneOf(value: number) {
  if (value > 0) return GAIN_TEXT;
  if (value < 0) return LOSS_TEXT;
  return "text-foreground";
}

export default function HoldingSummaryCards({
  holdings,
  summary,
  isLoading,
  hideValues = false,
  primaryCurrency: primaryCurrencyProp,
}: HoldingSummaryCardsProps) {
  const totalInvested = summary
    ? parseDecimal(summary.totalInvested)
    : holdings.reduce(
        (sum, holding) => sum + parseDecimal(holding.invested_amount),
        0,
      );
  const totalCurrent = summary
    ? parseDecimal(summary.totalCurrentValue)
    : holdings.reduce(
        (sum, holding) => sum + parseDecimal(holding.current_value),
        0,
      );
  const totalRealized = summary
    ? parseDecimal(summary.totalProfitLoss)
    : (() => {
        const hasGainAmounts = holdings.every(
          (h) => h.gain_amount != null && h.gain_amount !== "",
        );
        return hasGainAmounts
          ? holdings.reduce(
              (sum, holding) => sum + parseDecimal(holding.gain_amount),
              0,
            )
          : totalCurrent - totalInvested;
      })();
  const totalPercent = summary
    ? parseDecimal(summary.totalProfitLossPercentage)
    : totalInvested > 0
      ? (totalRealized / totalInvested) * 100
      : 0;
  const holdingsCount = summary?.holdingsCount ?? holdings.length;

  const mostCommonCurrency =
    holdings.length > 0
      ? holdings.reduce(
          (acc, holding) => {
            acc[holding.currency] = (acc[holding.currency] || 0) + 1;
            return acc;
          },
          {} as Record<string, number>,
        )
      : {};
  const primaryCurrency =
    primaryCurrencyProp ??
    (Object.keys(mostCommonCurrency).length > 0
      ? Object.entries(mostCommonCurrency).sort((a, b) => b[1] - a[1])[0][0]
      : "IDR");

  const maskValue = () => "••••••";

  const grid = "grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4";

  if (isLoading) {
    return (
      <ul className={grid} aria-busy aria-label="Loading portfolio summary">
        {Array.from({ length: 4 }).map((_, i) => (
          <li
            key={i}
            className="flex min-h-[124px] flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="size-8 rounded-lg" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-8 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  const valueChange = totalInvested > 0 ? (totalCurrent / totalInvested - 1) * 100 : null;
  const PlIcon = totalRealized > 0 ? ArrowUpRight : totalRealized < 0 ? ArrowDownRight : Minus;

  const cards = [
    {
      title: "Total invested",
      value: hideValues ? maskValue() : formatCurrency(totalInvested, primaryCurrency),
      icon: Wallet,
      tone: "text-chart-5 bg-chart-5/10",
      valueColor: "text-foreground",
      helper: `${holdingsCount} asset${holdingsCount === 1 ? "" : "s"} tracked`,
    },
    {
      title: "Current value",
      value: hideValues ? maskValue() : formatCurrency(totalCurrent, primaryCurrency),
      icon: PiggyBank,
      tone: "text-primary bg-primary/10",
      valueColor: "text-foreground",
      helper:
        hideValues || valueChange === null
          ? "—"
          : `${signOf(valueChange)}${Math.abs(valueChange).toFixed(2)}% vs invested`,
    },
    {
      title: "Profit / loss",
      value: hideValues
        ? maskValue()
        : `${signOf(totalRealized)}${formatCurrency(Math.abs(totalRealized), primaryCurrency)}`,
      icon: PlIcon,
      tone: hideValues
        ? "text-muted-foreground bg-muted"
        : totalRealized >= 0
          ? "text-emerald-700 bg-emerald-500/10 dark:text-emerald-400"
          : "text-rose-700 bg-rose-500/10 dark:text-rose-400",
      valueColor: hideValues ? "text-foreground" : toneOf(totalRealized),
      helper: hideValues ? "—" : `Total ${totalRealized >= 0 ? "gain" : "loss"} in ${primaryCurrency}`,
    },
    {
      title: "Return rate",
      value: hideValues ? maskValue() : `${signOf(totalPercent)}${Math.abs(totalPercent).toFixed(2)}%`,
      icon: Percent,
      tone: "text-chart-4 bg-chart-4/10",
      valueColor: hideValues ? "text-foreground" : toneOf(totalPercent),
      helper: hideValues ? "—" : "Profit / loss vs invested",
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <motion.ul
        className={grid}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.li
              key={card.title}
              variants={cardVariants}
              className="flex min-h-[124px] min-w-0 flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-muted-foreground sm:text-sm">
                  {card.title}
                </span>
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${card.tone}`}>
                  <Icon className="size-4" aria-hidden />
                </span>
              </div>
              <div className="min-w-0 space-y-1">
                <p
                  className={`break-words text-lg font-bold leading-7 tracking-tight tabular-nums sm:text-2xl sm:leading-8 ${card.valueColor}`}
                >
                  {card.value}
                </p>
                <p className="truncate text-xs text-muted-foreground">{card.helper}</p>
              </div>
            </motion.li>
          );
        })}
      </motion.ul>
    </MotionConfig>
  );
}
