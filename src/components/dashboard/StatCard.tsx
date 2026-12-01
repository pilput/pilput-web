import { Skeleton } from "@/components/ui/skeleton";

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  iconClassName: string;
  isLoading: boolean;
  helper?: string;
}

/** KPI tile matching the dashboard Overview cards. */
export function StatCard({ title, value, icon: Icon, iconClassName, isLoading, helper }: StatCardProps) {
  return (
    <div className="flex min-h-[112px] flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground sm:text-sm">{title}</span>
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${iconClassName}`}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="space-y-1">
        {isLoading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <p className="truncate text-2xl font-bold leading-8 tracking-tight tabular-nums text-foreground">
            {value}
          </p>
        )}
        {helper && <p className="truncate text-xs text-muted-foreground">{helper}</p>}
      </div>
    </div>
  );
}
