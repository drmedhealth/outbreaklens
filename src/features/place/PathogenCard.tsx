"use client";

import { Sparkline } from "@/components/charts/Sparkline";
import { Tilt } from "@/components/motion/Motion";
import { LevelBadge, TrendPill } from "@/components/ui/Level";
import { PATHOGEN_INFO, type Pathogen } from "@/lib/data/levels";
import type { PathogenSeries } from "@/lib/data/model";
import { cn, formatShortWeek, formatValue } from "@/lib/utils/format";

export const SERIES_COLOR: Readonly<Record<Pathogen, string>> = {
  covid: "rgb(var(--c-s1))",
  flu: "rgb(var(--c-s2))",
  rsv: "rgb(var(--c-s4))",
};

export function PathogenCard({
  pathogen,
  series,
  selected,
  onSelect,
}: {
  pathogen: Pathogen;
  series: PathogenSeries | undefined;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const info = PATHOGEN_INFO[pathogen];
  const latest = series?.latest;
  const level = latest?.level ?? "no-data";
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-wider text-muted uppercase">
            Wastewater · {info.virus}
          </p>
          <h3 className="mt-1 text-xl">{info.label}</h3>
        </div>
        <span
          aria-hidden
          className="mt-1 size-3 rounded-full"
          style={{ background: SERIES_COLOR[pathogen] }}
        />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <LevelBadge level={level} />
        {series && latest && <TrendPill trend={series.trend} changePct={series.changePct} />}
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <p className="text-sm text-muted">
          {latest ? (
            <>
              <span className="font-mono text-2xl font-bold text-ink">
                {formatValue(latest.value, 2)}
              </span>{" "}
              WVAL
              <span className="block text-xs">
                {latest.sites} site{latest.sites === 1 ? "" : "s"} · week ending{" "}
                {formatShortWeek(latest.week)}
              </span>
            </>
          ) : (
            "No sites reported in the last six months."
          )}
        </p>
        <Sparkline
          values={(series?.points ?? []).slice(-12).map((p) => p.value)}
          color={SERIES_COLOR[pathogen]}
          width={104}
          height={40}
        />
      </div>
    </>
  );

  return (
    <Tilt className="h-full" max={4}>
      {onSelect ? (
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          className={cn(
            "card block h-full w-full p-5 text-left transition-[box-shadow,border-color,transform] duration-300 hover:shadow-lift",
            selected && "!border-ink shadow-sticker dark:!border-sun",
          )}
        >
          {body}
          <span className="sr-only">Show the {info.label} trend chart</span>
        </button>
      ) : (
        <div className="card h-full p-5">{body}</div>
      )}
    </Tilt>
  );
}
