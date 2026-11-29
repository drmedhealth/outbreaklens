import { z } from "zod";

import { buildSummary, summaryToText } from "@/lib/summary/deterministic";

import {
  NationalMapSchema,
  PlaceSnapshotSchema,
  placeSlug,
  type AiSummary,
  type NationalMap,
  type Place,
  type PlaceSnapshot,
} from "./model";
import { fetchHospital, fetchPositivity } from "./respiratory";
import { fetchJson, type FetchJsonOptions } from "./soda";
import { stateByCode } from "./states";
import { fetchAggregateSeries, fetchCounty, fetchLatestWeek } from "./wastewater";

/**
 * Fetches everything a place page needs from CDC and returns one validated snapshot.
 * The same function runs in the browser (live view) and in the weekly GitHub Action
 * (static JSON for embeds), so both always agree.
 */
export async function buildPlaceSnapshot(
  place: Place,
  options: FetchJsonOptions & { ai?: AiSummary | null; now?: Date } = {},
): Promise<PlaceSnapshot> {
  const { weekEnd, cdcUpdated } = await fetchLatestWeek(options);
  if (!weekEnd) throw new Error("CDC returned no wastewater weeks.");
  const state = place.stateCode ? stateByCode(place.stateCode) : undefined;

  const wastewaterPromise =
    place.kind === "county" && state && place.county
      ? fetchCounty(state.name, place.county, weekEnd, options)
      : fetchAggregateSeries(state?.name ?? null, weekEnd, options).then((series) => ({
          series,
          sites: [],
        }));
  const jurisdiction = place.kind === "nation" ? "USA" : (state?.code ?? "USA");
  // Hospital and positivity data are context: a failure there should not blank the page.
  const hospitalPromise = fetchHospital(jurisdiction, options).catch(() => null);
  const positivityPromise =
    place.kind === "nation" ? fetchPositivity(options).catch(() => null) : Promise.resolve(null);

  const [wastewater, hospital, positivity] = await Promise.all([
    wastewaterPromise,
    hospitalPromise,
    positivityPromise,
  ]);

  const summary = buildSummary({
    place,
    nationalWeekEnd: weekEnd,
    wastewater: wastewater.series,
    hospital,
  });

  return PlaceSnapshotSchema.parse({
    version: 1,
    place,
    generatedAt: (options.now ?? new Date()).toISOString(),
    wastewater: { weekEnd, cdcUpdated, series: wastewater.series, sites: wastewater.sites },
    hospital,
    positivity,
    summary: { deterministic: summaryToText(summary), ai: options.ai ?? null },
  });
}

/* ------------------------------------------------------------------ */
/* Static snapshots (public/data)                                      */
/* ------------------------------------------------------------------ */

export const DATA_BASE = "/data";

export const SnapshotIndexSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string(),
  weekEnd: z.string().nullable(),
  places: z.array(
    z.object({ id: z.string(), name: z.string(), file: z.string(), ai: z.boolean() }),
  ),
});
export type SnapshotIndex = z.infer<typeof SnapshotIndexSchema>;

export function snapshotPath(placeId: string, base = DATA_BASE): string {
  return `${base}/places/${placeSlug(placeId)}.json`;
}

export async function loadStaticSnapshot(
  placeId: string,
  options: FetchJsonOptions & { base?: string } = {},
): Promise<PlaceSnapshot | null> {
  try {
    return await fetchJson(snapshotPath(placeId, options.base), PlaceSnapshotSchema, options);
  } catch {
    return null;
  }
}

export async function loadStaticNationalMap(
  options: FetchJsonOptions & { base?: string } = {},
): Promise<NationalMap | null> {
  try {
    return await fetchJson(
      `${options.base ?? DATA_BASE}/national-map.json`,
      NationalMapSchema,
      options,
    );
  } catch {
    return null;
  }
}
