import { CalendarClock, CloudOff, Database, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";

import { cn, daysBetween, formatWeek } from "@/lib/utils/format";

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton", className)} />;
}

export function ErrorPanel({
  title = "We couldn't load CDC data",
  message,
  onRetry,
  children,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  children?: ReactNode;
}) {
  return (
    <div role="alert" className="card flex flex-col items-start gap-3 border-danger/40 p-6">
      <span className="grid size-11 place-items-center rounded-2xl bg-danger-soft text-danger">
        <CloudOff aria-hidden className="size-5" />
      </span>
      <h2 className="text-xl">{title}</h2>
      <p className="text-muted">{message}</p>
      {children}
      {onRetry && (
        <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>
          <RefreshCw aria-hidden className="size-4" /> Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-start gap-3 p-6">
      <span className="grid size-11 place-items-center rounded-2xl bg-sun-soft text-sun-ink dark:text-sun">
        <Database aria-hidden className="size-5" />
      </span>
      <h2 className="text-xl">{title}</h2>
      {children && <div className="text-muted">{children}</div>}
    </div>
  );
}

/** Week of the data, when CDC published it, and whether the view is live or a saved snapshot. */
export function Freshness({
  weekEnd,
  cdcUpdated,
  source,
  generatedAt,
  className,
}: {
  weekEnd: string | null;
  cdcUpdated: string | null;
  source: "live" | "snapshot";
  generatedAt?: string;
  className?: string;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const lag = weekEnd ? daysBetween(weekEnd, today) : null;
  return (
    <p
      className={cn(
        "inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold text-muted",
        className,
      )}
    >
      <CalendarClock aria-hidden className="size-3.5 text-primary" />
      <span>
        Week ending <span className="text-ink">{formatWeek(weekEnd)}</span>
      </span>
      {cdcUpdated && <span aria-hidden>·</span>}
      {cdcUpdated && <span>CDC updated {formatWeek(cdcUpdated)}</span>}
      {lag != null && lag > 0 && (
        <span className="sr-only">. The data are {lag} days old, which is normal for CDC.</span>
      )}
      <span aria-hidden>·</span>
      <span className="inline-flex items-center gap-1">
        <span
          aria-hidden
          className={cn("size-1.5 rounded-full", source === "live" ? "bg-ok" : "bg-warn")}
        />
        {source === "live"
          ? "Live from data.cdc.gov"
          : `Saved snapshot${generatedAt ? ` from ${formatWeek(generatedAt)}` : ""}`}
      </span>
    </p>
  );
}
