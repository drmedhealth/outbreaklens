"use client";

import { List, Map as MapIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { LevelBadge, LevelLegend, TrendPill } from "@/components/ui/Level";
import { ErrorPanel, Freshness, Skeleton } from "@/components/ui/States";
import { USMap } from "@/components/map/USMap";
import { SERIES_COLOR } from "@/features/place/PathogenCard";
import { useNationalMap } from "@/hooks/useCdcData";
import { LEVELS, PATHOGEN_INFO, PATHOGENS, levelRank, type Pathogen } from "@/lib/data/levels";
import type { NationalMap } from "@/lib/data/model";
import { STATES } from "@/lib/data/states";
import { cn, formatValue } from "@/lib/utils/format";

export function levelCounts(map: NationalMap | null, pathogen: Pathogen) {
  const counts = Object.fromEntries(LEVELS.map((l) => [l, 0])) as Record<
    (typeof LEVELS)[number],
    number
  >;
  let reporting = 0;
  let sites = 0;
  for (const entry of Object.values(map?.states ?? {})) {
    const e = entry[pathogen];
    if (!e || e.level === "no-data") continue;
    counts[e.level] += 1;
    reporting += 1;
    sites += e.sites;
  }
  return { counts, reporting, sites };
}

/** Pathogen switch + choropleth or accessible list view of every state. */
export function MapPanel({ compact = false }: { compact?: boolean }) {
  const { state, retry } = useNationalMap();
  const [pathogen, setPathogen] = useState<Pathogen>("covid");
  const [view, setView] = useState<"map" | "list">("map");
  const map = state.status === "ready" ? state.data : null;
  const { counts, reporting } = useMemo(() => levelCounts(map, pathogen), [map, pathogen]);

  if (state.status === "error") return <ErrorPanel message={state.message} onRetry={retry} />;

  return (
    <div className="card overflow-hidden p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Virus" className="flex flex-wrap gap-2">
          {PATHOGENS.map((p) => (
            <button
              key={p}
              type="button"
              className="chip"
              aria-pressed={p === pathogen}
              onClick={() => setPathogen(p)}
            >
              <span
                aria-hidden
                className="size-2 rounded-full"
                style={{ background: SERIES_COLOR[p] }}
              />
              {PATHOGEN_INFO[p].label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="View" className="flex rounded-full bg-surface-2 p-1">
          {(["map", "list"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold text-muted transition-colors",
                view === v && "bg-surface text-ink shadow-soft",
              )}
            >
              {v === "map" ? (
                <MapIcon aria-hidden className="size-4" />
              ) : (
                <List aria-hidden className="size-4" />
              )}
              {v === "map" ? "Map" : "List"}
            </button>
          ))}
        </div>
      </div>

      {!map ? (
        <Skeleton className="mt-5 aspect-[975/610] w-full rounded-3xl" />
      ) : view === "map" ? (
        <div className="mt-4">
          <USMap map={map} pathogen={pathogen} />
        </div>
      ) : (
        <StateList map={map} pathogen={pathogen} compact={compact} />
      )}

      <div
        className={cn(
          "mt-4 flex flex-col gap-3",
          !compact && "xl:flex-row xl:items-center xl:justify-between",
        )}
      >
        <LevelLegend compact />
        {map && (
          <Freshness
            weekEnd={map.weekEnd}
            cdcUpdated={map.cdcUpdated}
            source={state.status === "ready" ? state.source : "live"}
            generatedAt={map.generatedAt}
          />
        )}
      </div>
      {map && (
        <p className="mt-3 text-sm text-muted">
          {reporting} of {STATES.length} states and territories reported{" "}
          {PATHOGEN_INFO[pathogen].label} wastewater data this week;{" "}
          <strong className="text-ink">{counts.high + counts["very-high"]}</strong> are at high or
          very high. Grey means no reporting sites, not zero virus.
        </p>
      )}
    </div>
  );
}

function StateList({
  map,
  pathogen,
  compact,
}: {
  map: NationalMap;
  pathogen: Pathogen;
  compact: boolean;
}) {
  const [sort, setSort] = useState<"name" | "level">("level");
  const rows = STATES.map((s) => ({ state: s, entry: map.states[s.code]?.[pathogen] })).sort(
    (a, b) =>
      sort === "name"
        ? a.state.name.localeCompare(b.state.name)
        : levelRank(b.entry?.level ?? "no-data") - levelRank(a.entry?.level ?? "no-data") ||
          (b.entry?.value ?? -1) - (a.entry?.value ?? -1),
  );
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center gap-2 text-sm">
        <span className="text-muted">Sort by</span>
        {(["level", "name"] as const).map((s) => (
          <button
            key={s}
            type="button"
            className="chip !py-1 !text-xs"
            aria-pressed={sort === s}
            onClick={() => setSort(s)}
          >
            {s === "level" ? "Level" : "Name"}
          </button>
        ))}
      </div>
      <div
        className={cn(
          "relative overflow-auto rounded-2xl border border-line/25",
          compact ? "max-h-[420px]" : "max-h-[640px]",
        )}
      >
        <table className="table-clean">
          <caption className="sr-only">
            {PATHOGEN_INFO[pathogen].label} wastewater viral activity level by state
          </caption>
          <thead className="sticky top-0 z-[1]">
            <tr>
              <th scope="col">State</th>
              <th scope="col">Level</th>
              <th scope="col" className="hidden sm:table-cell">
                WVAL
              </th>
              <th scope="col" className="hidden sm:table-cell">
                Week over week
              </th>
              <th scope="col" className="hidden md:table-cell">
                Sites
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ state, entry }) => (
              <tr key={state.code}>
                <td>
                  <Link href={`/state/${state.code.toLowerCase()}`} className="link">
                    {state.name}
                  </Link>
                </td>
                <td>
                  <LevelBadge level={entry?.level ?? "no-data"} size="sm" />
                </td>
                <td className="hidden font-mono sm:table-cell">{formatValue(entry?.value, 2)}</td>
                <td className="hidden sm:table-cell">
                  {entry ? <TrendPill trend={entry.trend} /> : "–"}
                </td>
                <td className="hidden font-mono md:table-cell">{entry?.sites ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
