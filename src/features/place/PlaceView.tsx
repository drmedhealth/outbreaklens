"use client";

import { Building2, FlaskConical, Info, MapPinned, Waves } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { LineChart } from "@/components/charts/LineChart";
import { Reveal } from "@/components/motion/Motion";
import { LevelBadge, LevelLegend } from "@/components/ui/Level";
import { EmptyState, ErrorPanel, Freshness, Skeleton } from "@/components/ui/States";
import { SummaryCard } from "@/features/summary/SummaryCard";
import { usePlaceSnapshot } from "@/hooks/useCdcData";
import { PATHOGEN_INFO, PATHOGENS, type Pathogen } from "@/lib/data/levels";
import { countyLabel, type Place, type PlaceSnapshot } from "@/lib/data/model";
import { stateByCode } from "@/lib/data/states";
import { cn, formatPopulation } from "@/lib/utils/format";

import { CountyPicker } from "./CountyPicker";
import { PathogenCard, SERIES_COLOR } from "./PathogenCard";

export function PlaceView({ place }: { place: Place }) {
  const { state, retry } = usePlaceSnapshot(place);

  if (state.status === "loading") return <PlaceSkeleton />;
  if (state.status === "error") {
    return (
      <div className="container-page py-10">
        <ErrorPanel message={state.message} onRetry={retry}>
          <p className="text-sm text-muted">
            OutbreakLens reads CDC open data directly from your browser. No saved snapshot exists
            for this place yet, so there is nothing to show offline.
          </p>
        </ErrorPanel>
      </div>
    );
  }
  return <PlaceContent snapshot={state.data} source={state.source} />;
}

function PlaceSkeleton() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading CDC data…</span>
      <Skeleton className="h-8 w-72 rounded-full" />
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {PATHOGENS.map((p) => (
          <Skeleton key={p} className="h-48 rounded-3xl" />
        ))}
      </div>
      <Skeleton className="mt-6 h-72 rounded-3xl" />
    </div>
  );
}

function Section({
  id,
  icon,
  title,
  children,
  note,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  children: ReactNode;
  note?: ReactNode;
}) {
  return (
    <Reveal as="section" className="card p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id={id} className="flex items-center gap-3 text-2xl">
          <span className="grid size-10 grid-cols-1 place-items-center rounded-2xl bg-sky-soft text-primary">
            {icon}
          </span>
          {title}
        </h2>
        {note}
      </div>
      <div className="mt-5">{children}</div>
    </Reveal>
  );
}

function PlaceContent({
  snapshot,
  source,
}: {
  snapshot: PlaceSnapshot;
  source: "live" | "snapshot";
}) {
  const { place, wastewater, hospital } = snapshot;
  const [pathogen, setPathogen] = useState<Pathogen>(() => {
    // Open on the virus with the most recent signal, defaulting to COVID-19.
    return PATHOGENS.find((p) => wastewater.series[p]?.latest) ?? "covid";
  });
  const anyWastewater = PATHOGENS.some((p) => wastewater.series[p]?.latest);
  const state = place.stateCode ? stateByCode(place.stateCode) : undefined;
  const selected = wastewater.series[pathogen];

  return (
    <div className="container-page flex flex-col gap-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Freshness
          weekEnd={wastewater.weekEnd}
          cdcUpdated={wastewater.cdcUpdated}
          source={source}
          generatedAt={snapshot.generatedAt}
        />
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/compare?places=${encodeURIComponent(place.id)}`}
            className="btn btn-outline btn-sm"
          >
            Compare
          </Link>
          <Link
            href={`/embed?place=${encodeURIComponent(place.id)}`}
            className="btn btn-primary btn-sm"
          >
            Embed this place
          </Link>
        </div>
      </div>

      {source === "snapshot" && (
        <p role="status" className="rounded-2xl bg-warn-soft px-4 py-3 text-sm text-ink">
          data.cdc.gov could not be reached, so you are seeing the last weekly snapshot saved by
          OutbreakLens. It may be a week or more old.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {PATHOGENS.map((p, i) => (
          <Reveal key={p} delay={i * 0.08} className="h-full">
            <PathogenCard
              pathogen={p}
              series={wastewater.series[p]}
              selected={p === pathogen}
              onSelect={() => setPathogen(p)}
            />
          </Reveal>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Reveal>
          <SummaryCard snapshot={snapshot} />
        </Reveal>

        <div className="flex flex-col gap-6">
          {place.kind === "state" && state && (
            <Reveal className="card p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-lg">
                <MapPinned aria-hidden className="size-5 text-pop" /> Counties and sewersheds
              </h2>
              <p className="mt-1 text-sm text-muted">
                Pick a county to see the treatment plants that serve it.
              </p>
              <CountyPicker stateCode={state.code} />
            </Reveal>
          )}
          {place.kind === "county" && state && (
            <Reveal className="card p-5 sm:p-6">
              <h2 className="text-lg">Part of {state.name}</h2>
              <p className="mt-1 text-sm text-muted">
                Hospital data are only published statewide, so the hospital chart shows {state.name}
                .
              </p>
              <Link
                href={`/state/${state.code.toLowerCase()}`}
                className="btn btn-outline btn-sm mt-3"
              >
                Open {state.name}
              </Link>
            </Reveal>
          )}
          <Reveal className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-lg">
              <Info aria-hidden className="size-5 text-primary" /> Reading the levels
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              CDC&apos;s wastewater viral activity level (WVAL) compares this week with each
              site&apos;s own baseline. Higher means more virus in sewage, which usually means more
              infections in the community, including people without symptoms.
            </p>
            <LevelLegend className="mt-3" compact />
            <Link href="/about-data" className="link mt-3 inline-block text-sm">
              How CDC defines the levels
            </Link>
          </Reveal>
        </div>
      </div>

      <Section
        id="ww-trend"
        icon={<Waves aria-hidden className="size-5" />}
        title="Wastewater trend"
        note={selected?.latest ? <LevelBadge level={selected.latest.level} size="sm" /> : undefined}
      >
        <div role="group" aria-label="Choose a virus" className="mb-4 flex flex-wrap gap-2">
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
        {anyWastewater && selected?.latest ? (
          <LineChart
            title={`${PATHOGEN_INFO[pathogen].label} wastewater viral activity level, ${place.name}, last 26 weeks`}
            series={[
              {
                id: pathogen,
                label: PATHOGEN_INFO[pathogen].label,
                color: SERIES_COLOR[pathogen],
                points: selected.points,
              },
            ]}
            bandsFor={pathogen}
            valueLabel="WVAL"
            digits={2}
            height={280}
          />
        ) : (
          <EmptyState title={`No ${PATHOGEN_INFO[pathogen].label} wastewater data here`}>
            No sampling site in{" "}
            {place.kind === "county" && place.county ? countyLabel(place.county) : place.name}{" "}
            reported {PATHOGEN_INFO[pathogen].noun} results to CDC in the last six months. Not every
            community is covered by wastewater surveillance.{" "}
            {state && place.kind === "county" && (
              <Link href={`/state/${state.code.toLowerCase()}`} className="link">
                See statewide data
              </Link>
            )}
          </EmptyState>
        )}
      </Section>

      {hospital && (
        <Section
          id="hospital"
          icon={<Building2 aria-hidden className="size-5" />}
          title={
            place.kind === "county"
              ? `Hospital admissions in ${state?.name ?? "the state"}`
              : "Hospital admissions"
          }
          note={
            <span className="text-xs font-semibold text-muted">
              New admissions per 100,000 people
            </span>
          }
        >
          <div className="mb-4 flex flex-wrap gap-2">
            {PATHOGENS.map((p) => {
              const latest = hospital.series[p]?.latest;
              return (
                <span
                  key={p}
                  className="inline-flex items-center gap-2 rounded-full bg-surface-2 py-1 pr-1 pl-3 text-sm font-semibold"
                >
                  {PATHOGEN_INFO[p].clinicalNoun === "flu" ? "Flu" : PATHOGEN_INFO[p].clinicalNoun}
                  <LevelBadge level={latest?.level ?? "no-data"} size="sm" />
                </span>
              );
            })}
          </div>
          <LineChart
            title={`New hospital admissions per 100,000 people, ${hospital.jurisdiction === "USA" ? "United States" : (stateByCode(hospital.jurisdiction)?.name ?? hospital.jurisdiction)}`}
            series={PATHOGENS.map((p) => ({
              id: p,
              label:
                PATHOGEN_INFO[p].clinicalNoun === "flu"
                  ? "Flu (all types)"
                  : PATHOGEN_INFO[p].clinicalNoun,
              color: SERIES_COLOR[p],
              points: (hospital.series[p]?.points ?? []).map((pt) => ({
                week: pt.week,
                value: pt.rate,
              })),
            }))}
            valueLabel="per 100k"
            digits={2}
          />
          <p className="mt-3 text-xs text-muted">
            Source: CDC NHSN Hospital Respiratory Data. Levels use CDC thresholds for each virus and
            jurisdiction. Not every hospital reports every week.
          </p>
        </Section>
      )}

      {snapshot.positivity && (
        <Section
          id="positivity"
          icon={<FlaskConical aria-hidden className="size-5" />}
          title="Lab test positivity (national)"
        >
          <LineChart
            title="Percent of laboratory tests positive, United States"
            series={PATHOGENS.map((p) => ({
              id: p,
              label: p === "flu" ? "Influenza (all types)" : PATHOGEN_INFO[p].label,
              color: SERIES_COLOR[p],
              points: (snapshot.positivity?.[p] ?? []).map((pt) => ({
                week: pt.week,
                value: pt.percent,
              })),
            }))}
            valueLabel="% positive"
          />
          <p className="mt-3 text-xs text-muted">
            Source: CDC NREVSS. Counts tests, not people; provisional and may change.
          </p>
        </Section>
      )}

      {place.kind === "county" && (
        <Section
          id="sites"
          icon={<Waves aria-hidden className="size-5" />}
          title="Sampling sites serving this county"
        >
          {wastewater.sites.length === 0 ? (
            <p className="text-muted">
              No sampling sites were found for this county in the last six months.
            </p>
          ) : (
            <div className="relative overflow-x-auto rounded-2xl border border-line/25">
              <table className="table-clean min-w-[560px]">
                <caption className="sr-only">
                  Wastewater sampling sites and their latest CDC level
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Site (CDC id)</th>
                    <th scope="col">Counties served</th>
                    <th scope="col">Population</th>
                    {PATHOGENS.map((p) => (
                      <th key={p} scope="col">
                        {PATHOGEN_INFO[p].label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {wastewater.sites.map((site) => (
                    <tr key={site.id}>
                      <td className="font-mono text-xs">{site.id.replace("ID:", "#")}</td>
                      <td className="text-sm">{site.counties}</td>
                      <td className="font-mono text-sm">{formatPopulation(site.population)}</td>
                      {PATHOGENS.map((p) => (
                        <td key={p}>
                          <LevelBadge level={site.levels[p] ?? "no-data"} size="sm" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className={cn("mt-3 text-xs text-muted")}>
            Site ids are CDC&apos;s anonymous plant identifiers. A plant can serve several counties;
            the county value is the median of its sites. Levels shown are each site&apos;s latest
            CDC category.
          </p>
        </Section>
      )}
    </div>
  );
}
