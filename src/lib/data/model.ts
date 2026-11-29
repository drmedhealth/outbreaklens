import { z } from "zod";

import { LEVELS, PATHOGENS, type Pathogen } from "./levels";
import { stateByCode } from "./states";

const LevelSchema = z.enum([...LEVELS, "no-data"]);
const PathogenSchema = z.enum(PATHOGENS);
const TrendSchema = z.enum(["up", "down", "steady", "unknown"]);

export const PlaceSchema = z.object({
  kind: z.enum(["nation", "state", "county"]),
  /** "US", "CA" or "CA:Los Angeles". */
  id: z.string(),
  name: z.string(),
  stateCode: z.string().nullable(),
  county: z.string().nullable(),
});
export type Place = z.infer<typeof PlaceSchema>;

export const WeekPointSchema = z.object({
  week: z.string(),
  value: z.number().nullable(),
  level: LevelSchema,
  sites: z.number().int().nonnegative(),
});
export type WeekPoint = z.infer<typeof WeekPointSchema>;

export const PathogenSeriesSchema = z.object({
  pathogen: PathogenSchema,
  points: z.array(WeekPointSchema),
  latest: WeekPointSchema.nullable(),
  previous: WeekPointSchema.nullable(),
  trend: TrendSchema,
  changePct: z.number().nullable(),
});
export type PathogenSeries = z.infer<typeof PathogenSeriesSchema>;

export const SiteSchema = z.object({
  id: z.string(),
  counties: z.string(),
  population: z.number().nullable(),
  source: z.string().nullable(),
  levels: z.partialRecord(PathogenSchema, LevelSchema),
});
export type SiteInfo = z.infer<typeof SiteSchema>;

export const HospitalPointSchema = z.object({
  week: z.string(),
  rate: z.number().nullable(),
  level: LevelSchema,
});
export type HospitalPoint = z.infer<typeof HospitalPointSchema>;

export const HospitalSeriesSchema = z.object({
  pathogen: PathogenSchema,
  points: z.array(HospitalPointSchema),
  latest: HospitalPointSchema.nullable(),
  trend: TrendSchema,
});
export type HospitalSeries = z.infer<typeof HospitalSeriesSchema>;

export const PositivityPointSchema = z.object({ week: z.string(), percent: z.number() });
export type PositivityPoint = z.infer<typeof PositivityPointSchema>;

export const AiSummarySchema = z.object({
  text: z.string(),
  provider: z.string(),
  model: z.string(),
  generatedAt: z.string(),
});
export type AiSummary = z.infer<typeof AiSummarySchema>;

export const PlaceSnapshotSchema = z.object({
  version: z.literal(1),
  place: PlaceSchema,
  generatedAt: z.string(),
  wastewater: z.object({
    weekEnd: z.string().nullable(),
    cdcUpdated: z.string().nullable(),
    series: z.record(PathogenSchema, PathogenSeriesSchema),
    sites: z.array(SiteSchema),
  }),
  hospital: z
    .object({
      jurisdiction: z.string(),
      weekEnd: z.string().nullable(),
      series: z.record(PathogenSchema, HospitalSeriesSchema),
    })
    .nullable(),
  positivity: z.record(PathogenSchema, z.array(PositivityPointSchema)).nullable(),
  summary: z.object({ deterministic: z.string(), ai: AiSummarySchema.nullable() }),
});
export type PlaceSnapshot = z.infer<typeof PlaceSnapshotSchema>;

export const StateMapEntrySchema = z.object({
  value: z.number().nullable(),
  level: LevelSchema,
  sites: z.number().int().nonnegative(),
  trend: TrendSchema,
});
export type StateMapEntry = z.infer<typeof StateMapEntrySchema>;

export const NationalMapSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string(),
  weekEnd: z.string().nullable(),
  cdcUpdated: z.string().nullable(),
  /** Keyed by state code, then pathogen. States with no reporting sites are absent. */
  states: z.record(z.string(), z.partialRecord(PathogenSchema, StateMapEntrySchema)),
});
export type NationalMap = z.infer<typeof NationalMapSchema>;

/* ------------------------------------------------------------------ */
/* Place ids                                                           */
/* ------------------------------------------------------------------ */

export const NATION: Place = {
  kind: "nation",
  id: "US",
  name: "United States",
  stateCode: null,
  county: null,
};

/** Parses "US", "CA" or "CA:Los Angeles" (county names are case-sensitive, as CDC spells them). */
export function parsePlaceId(raw: string | null | undefined): Place | null {
  const value = raw?.trim();
  if (!value) return null;
  if (value.toUpperCase() === "US") return NATION;
  const [code = "", ...rest] = value.split(":");
  const state = stateByCode(code);
  if (!state) return null;
  const county = rest.join(":").trim();
  if (!county) {
    return { kind: "state", id: state.code, name: state.name, stateCode: state.code, county: null };
  }
  return {
    kind: "county",
    id: `${state.code}:${county}`,
    name: `${countyLabel(county)}, ${state.code}`,
    stateCode: state.code,
    county,
  };
}

/** "Los Angeles" -> "Los Angeles County"; county equivalents keep their own suffix. */
export function countyLabel(county: string): string {
  return /\b(county|parish|borough|census area|municipality|city)$/i.test(county)
    ? county
    : `${county} County`;
}

/** File-system safe slug for static snapshot files: "CA:Los Angeles" -> "ca--los-angeles". */
export function placeSlug(id: string): string {
  return id
    .toLowerCase()
    .replace(":", "--")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function placeHref(place: Pick<Place, "kind" | "stateCode" | "county">): string {
  if (place.kind === "nation" || !place.stateCode) return "/explore";
  if (place.kind === "state") return `/state/${place.stateCode.toLowerCase()}/`;
  return `/county/?state=${place.stateCode}&name=${encodeURIComponent(place.county ?? "")}`;
}

export function emptySeries(pathogen: Pathogen): PathogenSeries {
  return { pathogen, points: [], latest: null, previous: null, trend: "unknown", changePct: null };
}
