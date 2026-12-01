import Link from "next/link";
import { ArrowRight } from "lucide-react";

const MONTH_LABELS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

interface HoldingHeaderProps {
  /** 1-12 */
  month?: number;
  year?: number;
  /** Show link to the overview page (defaults to true on the holdings list page) */
  showOverviewLink?: boolean;
}

export default function HoldingHeader({
  month,
  year,
  showOverviewLink = true,
}: HoldingHeaderProps) {
  const periodLabel =
    month && year && month >= 1 && month <= 12
      ? `${MONTH_LABELS[month - 1]} ${year}`
      : null;

  return (
    <div className="min-w-0 flex-1 space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground md:text-3xl">
          Holdings
        </h1>
        {periodLabel && (
          <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
            {periodLabel}
          </span>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        Track and manage your investments month by month.
        {showOverviewLink && (
          <>
            {" "}
            <Link
              href="/dashboard/holdings/overview"
              className="inline-flex items-center gap-1 rounded font-medium text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              Portfolio overview
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
