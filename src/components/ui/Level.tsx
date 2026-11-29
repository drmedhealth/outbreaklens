import { ArrowDownRight, ArrowRight, ArrowUpRight, CircleHelp } from "lucide-react";

import { LEVELS, LEVEL_LABEL, levelRank, type LevelOrNone, type Trend } from "@/lib/data/levels";
import { cn } from "@/lib/utils/format";

export function levelClass(level: LevelOrNone): string {
  return `lvl-${levelRank(level)}`;
}

/** Five segments filled up to the level: an ordinal cue that does not depend on colour. */
export function LevelMeter({ level, className }: { level: LevelOrNone; className?: string }) {
  const rank = levelRank(level);
  return (
    <span aria-hidden className={cn("inline-flex items-end gap-[3px]", className)}>
      {LEVELS.map((l, i) => (
        <span
          key={l}
          className={cn(
            "w-[5px] rounded-full transition-colors",
            i < rank ? "bg-current" : "bg-current opacity-25",
          )}
          style={{ height: `${6 + i * 2.5}px` }}
        />
      ))}
    </span>
  );
}

export function LevelBadge({
  level,
  size = "md",
  className,
}: {
  level: LevelOrNone;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      className={cn(
        levelClass(level),
        "inline-flex items-center gap-2 rounded-full font-display font-extrabold whitespace-nowrap ring-1 ring-shade/10 ring-inset",
        size === "sm" && "px-2.5 py-1 text-xs",
        size === "md" && "px-3 py-1.5 text-sm",
        size === "lg" && "px-4 py-2 text-base",
        className,
      )}
    >
      <LevelMeter level={level} />
      {LEVEL_LABEL[level]}
    </span>
  );
}

const TREND_META: Readonly<
  Record<Trend, { label: string; icon: typeof ArrowUpRight; className: string }>
> = {
  up: { label: "Rising", icon: ArrowUpRight, className: "bg-pop-soft text-ink" },
  down: { label: "Falling", icon: ArrowDownRight, className: "bg-sky-soft text-ink" },
  steady: { label: "About the same", icon: ArrowRight, className: "bg-surface-2 text-ink" },
  unknown: { label: "No comparison", icon: CircleHelp, className: "bg-surface-2 text-muted" },
};

export function TrendPill({
  trend,
  changePct,
  className,
}: {
  trend: Trend;
  changePct?: number | null;
  className?: string;
}) {
  const meta = TREND_META[trend];
  const Icon = meta.icon;
  const pct =
    changePct != null && trend !== "unknown"
      ? ` ${changePct > 0 ? "+" : ""}${Math.round(changePct)}%`
      : "";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
        meta.className,
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {meta.label}
      {pct && <span className="font-mono font-semibold">{pct}</span>}
      <span className="sr-only"> compared with the previous week</span>
    </span>
  );
}

export function LevelLegend({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const all: LevelOrNone[] = [...LEVELS, "no-data"];
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Level legend">
      {all.map((l) => (
        <li
          key={l}
          className={cn(
            levelClass(l),
            "inline-flex items-center gap-1.5 rounded-full font-semibold ring-1 ring-shade/10 ring-inset",
            compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
          )}
        >
          <LevelMeter level={l} />
          {LEVEL_LABEL[l]}
        </li>
      ))}
    </ul>
  );
}
