"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { LineChart } from "@/components/charts/LineChart";
import { CountUp, Reveal } from "@/components/motion/Motion";
import { Skeleton } from "@/components/ui/States";
import { MapPanel, levelCounts } from "@/features/explore/MapPanel";
import { SERIES_COLOR } from "@/features/place/PathogenCard";
import { useNationalMap, usePlaceSnapshot } from "@/hooks/useCdcData";
import { PATHOGEN_INFO, PATHOGENS } from "@/lib/data/levels";
import { NATION } from "@/lib/data/model";

function Stat({ value, label, accent }: { value: number | null; label: string; accent: string }) {
  return (
    <div className="card relative overflow-hidden p-4 sm:p-5">
      <span aria-hidden className={`absolute top-0 left-0 h-full w-1.5 ${accent}`} />
      {value == null ? (
        <Skeleton className="h-9 w-20" />
      ) : (
        <CountUp
          value={value}
          className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl"
        />
      )}
      <p className="mt-1 text-xs text-muted sm:text-sm">{label}</p>
    </div>
  );
}

export function NationalSnapshot() {
  const { state: mapState } = useNationalMap();
  const { state: usState } = usePlaceSnapshot(NATION);
  const map = mapState.status === "ready" ? mapState.data : null;
  const covid = levelCounts(map, "covid");
  const flu = levelCounts(map, "flu");
  const sites =
    usState.status === "ready"
      ? (usState.data.wastewater.series.covid?.latest?.sites ?? null)
      : null;

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat
          value={map ? covid.reporting : null}
          label="states reporting wastewater data"
          accent="bg-primary"
        />
        <Stat value={sites} label="sampling sites with a COVID-19 level" accent="bg-sun" />
        <Stat
          value={map ? covid.counts.high + covid.counts["very-high"] : null}
          label="states at high+ for COVID-19"
          accent="bg-pop"
        />
        <Stat
          value={map ? flu.counts.high + flu.counts["very-high"] : null}
          label="states at high+ for flu A"
          accent="bg-s4"
        />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Reveal>
          <MapPanel compact />
        </Reveal>
        <Reveal delay={0.1} className="card p-5 sm:p-6">
          <h3 className="text-xl">National wastewater trend</h3>
          <p className="mt-1 text-sm text-muted">Median WVAL across all US sites, last 26 weeks.</p>
          <div className="mt-4">
            {usState.status === "ready" ? (
              <LineChart
                title="US national median wastewater viral activity level by virus"
                series={PATHOGENS.map((p) => ({
                  id: p,
                  label: PATHOGEN_INFO[p].label,
                  color: SERIES_COLOR[p],
                  points: usState.data.wastewater.series[p]?.points ?? [],
                }))}
                valueLabel="WVAL"
                digits={2}
                height={230}
              />
            ) : usState.status === "loading" ? (
              <Skeleton className="h-[230px] w-full rounded-2xl" />
            ) : (
              <p className="text-sm text-muted">{usState.message}</p>
            )}
          </div>
          <Link href="/explore" className="btn btn-outline btn-sm mt-4">
            Open the national page <ArrowRight aria-hidden className="size-4" />
          </Link>
        </Reveal>
      </div>
    </div>
  );
}
