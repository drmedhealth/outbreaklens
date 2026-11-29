"use client";

import { Plus, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";

import { LineChart } from "@/components/charts/LineChart";
import { Reveal } from "@/components/motion/Motion";
import { LevelBadge, TrendPill } from "@/components/ui/Level";
import { PlaceSearch } from "@/components/ui/PlaceSearch";
import { EmptyState, Skeleton } from "@/components/ui/States";
import { useManySnapshots, useStateCounties } from "@/hooks/useCdcData";
import { PATHOGEN_INFO, PATHOGENS, type Pathogen } from "@/lib/data/levels";
import { parsePlaceId, placeHref, type Place } from "@/lib/data/model";
import { STATES } from "@/lib/data/states";
import { wastewaterSentence } from "@/lib/summary/deterministic";
import { formatValue } from "@/lib/utils/format";

export const MAX_PLACES = 4;
const COLORS = ["rgb(var(--c-s1))", "rgb(var(--c-s2))", "rgb(var(--c-s3))", "rgb(var(--c-s4))"];
const DEFAULT_IDS = ["US", "CA", "TX"];

export function parsePlaceList(value: string | null): Place[] {
  const ids = (value ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const id of ids.length ? ids : DEFAULT_IDS) {
    const place = parsePlaceId(id);
    if (place && !seen.has(place.id) && out.length < MAX_PLACES) {
      seen.add(place.id);
      out.push(place);
    }
  }
  return out;
}

export function CountyAdder({
  onAdd,
  disabled,
}: {
  onAdd: (id: string) => void;
  disabled: boolean;
}) {
  const uid = useId();
  const [stateCode, setStateCode] = useState("");
  const { state } = useStateCounties(stateCode || null);
  return (
    <div className="flex flex-wrap items-end gap-2">
      <div>
        <label htmlFor={`${uid}-s`} className="label">
          County: state
        </label>
        <select
          id={`${uid}-s`}
          className="input !w-44 !py-2"
          value={stateCode}
          onChange={(e) => setStateCode(e.target.value)}
          disabled={disabled}
        >
          <option value="">Choose…</option>
          {STATES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${uid}-c`} className="label">
          County
        </label>
        <select
          id={`${uid}-c`}
          className="input !w-52 !py-2"
          disabled={disabled || !stateCode || state.status !== "ready"}
          value=""
          onChange={(e) => e.target.value && onAdd(`${stateCode}:${e.target.value}`)}
        >
          <option value="">
            {!stateCode
              ? "Pick a state first"
              : state.status === "loading"
                ? "Loading…"
                : "Add a county…"}
          </option>
          {state.status === "ready" &&
            state.data.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
        </select>
      </div>
    </div>
  );
}

export function Compare() {
  const router = useRouter();
  const params = useSearchParams();
  const places = useMemo(() => parsePlaceList(params.get("places")), [params]);
  const [pathogen, setPathogen] = useState<Pathogen>("covid");
  const { state } = useManySnapshots(places);

  const update = (next: Place[]) => {
    const value = next.map((p) => p.id).join(",");
    router.replace(`/compare?places=${encodeURIComponent(value)}`, { scroll: false });
  };
  const add = (id: string) => {
    const place = parsePlaceId(id);
    if (!place || places.some((p) => p.id === place.id) || places.length >= MAX_PLACES) return;
    update([...places, place]);
  };
  const remove = (id: string) => update(places.filter((p) => p.id !== id));
  const full = places.length >= MAX_PLACES;

  return (
    <div className="container-page flex flex-col gap-6 py-10">
      <section className="card p-5 sm:p-6" aria-labelledby="pick-title">
        <h2 id="pick-title" className="text-xl">
          Places{" "}
          <span className="font-mono text-sm text-muted">
            ({places.length}/{MAX_PLACES})
          </span>
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {places.map((p, i) => (
            <li
              key={p.id}
              className="inline-flex items-center gap-2 rounded-full border-2 border-ink py-1 pr-1 pl-3 font-semibold dark:border-line"
            >
              <span
                aria-hidden
                className="size-2.5 rounded-full"
                style={{ background: COLORS[i] }}
              />
              {p.name}
              <button
                type="button"
                onClick={() => remove(p.id)}
                disabled={places.length <= 2}
                className="grid size-7 grid-cols-1 place-items-center rounded-full hover:bg-surface-2 disabled:opacity-40"
                aria-label={`Remove ${p.name}`}
                title={
                  places.length <= 2 ? "Compare needs at least two places" : `Remove ${p.name}`
                }
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="label inline-flex items-center gap-1.5">
              <Plus aria-hidden className="size-4" /> Add a state
            </p>
            {full ? (
              <p className="text-sm text-muted">
                Remove a place to add another (maximum {MAX_PLACES}).
              </p>
            ) : (
              <PlaceSearch
                onPick={(id) => add(id)}
                placeholder="Add a state or the United States"
              />
            )}
          </div>
          <CountyAdder onAdd={add} disabled={full} />
        </div>
      </section>

      <div role="group" aria-label="Virus" className="flex flex-wrap gap-2">
        {PATHOGENS.map((p) => (
          <button
            key={p}
            type="button"
            className="chip"
            aria-pressed={p === pathogen}
            onClick={() => setPathogen(p)}
          >
            {PATHOGEN_INFO[p].label}
          </button>
        ))}
      </div>

      {state.status === "loading" && <Skeleton className="h-96 rounded-3xl" />}
      {state.status === "error" && (
        <EmptyState title="Could not load these places">{state.message}</EmptyState>
      )}
      {state.status === "ready" && (
        <>
          <Reveal className="card p-5 sm:p-7">
            <h2 className="text-2xl">{PATHOGEN_INFO[pathogen].label} wastewater, side by side</h2>
            <p className="mt-1 text-sm text-muted">
              Median WVAL across each place&apos;s sites. Bands show CDC levels.
            </p>
            <div className="mt-5">
              <LineChart
                title={`${PATHOGEN_INFO[pathogen].label} wastewater viral activity level: ${places.map((p) => p.name).join(", ")}`}
                series={state.data.map((r, i) => ({
                  id: r.place.id,
                  label: r.place.name,
                  color: COLORS[i] ?? "rgb(var(--c-s1))",
                  points: r.snapshot?.wastewater.series[pathogen]?.points ?? [],
                }))}
                bandsFor={pathogen}
                valueLabel="WVAL"
                digits={2}
                height={300}
              />
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {state.data.map((r, i) => {
              const s = r.snapshot?.wastewater.series[pathogen];
              return (
                <Reveal
                  key={r.place.id}
                  delay={i * 0.06}
                  className="card relative overflow-hidden p-5"
                >
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-1.5"
                    style={{ background: COLORS[i] }}
                  />
                  <h3 className="text-lg">
                    <Link href={placeHref(r.place)} className="hover:underline">
                      {r.place.name}
                    </Link>
                  </h3>
                  {r.error ? (
                    <p className="mt-2 text-sm text-danger">{r.error}</p>
                  ) : (
                    <>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <LevelBadge level={s?.latest?.level ?? "no-data"} size="sm" />
                        {s?.latest && <TrendPill trend={s.trend} changePct={s.changePct} />}
                      </div>
                      <p className="mt-3 font-mono text-sm text-muted">
                        WVAL {formatValue(s?.latest?.value, 2)} · {s?.latest?.sites ?? 0} sites
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-ink">
                        {r.snapshot &&
                          wastewaterSentence(s, pathogen, r.place, r.snapshot.wastewater.weekEnd)}
                      </p>
                    </>
                  )}
                </Reveal>
              );
            })}
          </div>

          <Reveal className="card relative overflow-x-auto p-0">
            <table className="table-clean min-w-[560px]">
              <caption className="p-4 text-left font-display text-lg font-bold">
                All viruses at a glance
              </caption>
              <thead>
                <tr>
                  <th scope="col">Place</th>
                  {PATHOGENS.map((p) => (
                    <th key={p} scope="col">
                      {PATHOGEN_INFO[p].label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {state.data.map((r) => (
                  <tr key={r.place.id}>
                    <th
                      scope="row"
                      className="!bg-transparent !text-sm !font-semibold !text-ink !normal-case"
                    >
                      {r.place.name}
                    </th>
                    {PATHOGENS.map((p) => {
                      const s = r.snapshot?.wastewater.series[p];
                      return (
                        <td key={p}>
                          <span className="flex flex-wrap items-center gap-1.5">
                            <LevelBadge level={s?.latest?.level ?? "no-data"} size="sm" />
                            {s?.latest && <TrendPill trend={s.trend} />}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </>
      )}
    </div>
  );
}
