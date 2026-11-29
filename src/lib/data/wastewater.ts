import { z } from "zod";

import { soqlString, sodaUrl } from "./datasets";
import {
  PATHOGENS,
  classifyWval,
  median,
  parseCdcLevel,
  pathogenFromTarget,
  percentChange,
  trendOf,
  type LevelOrNone,
  type Pathogen,
} from "./levels";
import {
  emptySeries,
  type NationalMap,
  type PathogenSeries,
  type SiteInfo,
  type StateMapEntry,
  type WeekPoint,
} from "./model";
import { fetchJson, isoDate, numeric, optionalNumeric, type FetchJsonOptions } from "./soda";
import { stateByName } from "./states";

/** How many weeks of history the trend charts show. */
export const HISTORY_WEEKS = 26;

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

export function addDays(isoDay: string, days: number): string {
  const date = new Date(`${isoDay}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ */
/* Latest week                                                         */
/* ------------------------------------------------------------------ */

const LatestSchema = z
  .array(
    z.object({
      week_end: isoDate.optional(),
      date_updated: z.string().optional(),
    }),
  )
  .transform((rows) => ({
    weekEnd: rows[0]?.week_end ?? null,
    // "2026-11-20 11:03" -> "2026-11-20"
    cdcUpdated: rows[0]?.date_updated?.slice(0, 10) ?? null,
  }));

export function latestWeekUrl(): string {
  return sodaUrl("wval", {
    select: "max(week_end) as week_end, max(date_updated) as date_updated",
  });
}

export async function fetchLatestWeek(
  options?: FetchJsonOptions,
): Promise<{ weekEnd: string | null; cdcUpdated: string | null }> {
  return fetchJson(latestWeekUrl(), LatestSchema, options);
}

/* ------------------------------------------------------------------ */
/* Aggregated series (nation, state)                                   */
/* ------------------------------------------------------------------ */

const AggregateRowSchema = z.object({
  pathogen_target: z.string(),
  week_end: isoDate,
  wval: optionalNumeric,
  sites: numeric,
});
const AggregateRowsSchema = z.array(AggregateRowSchema);
export type AggregateRow = z.infer<typeof AggregateRowSchema>;

export function aggregateSeriesUrl(stateName: string | null, latestWeek: string): string {
  const since = addDays(latestWeek, -7 * (HISTORY_WEEKS - 1));
  const where = [
    `week_end >= ${soqlString(since)}`,
    ...(stateName ? [`state_territory = ${soqlString(stateName)}`] : []),
  ].join(" AND ");
  return sodaUrl("wval", {
    select: "pathogen_target, week_end, median(site_wval) as wval, count(site_wval) as sites",
    where,
    group: "pathogen_target, week_end",
    order: "week_end",
    limit: 5000,
  });
}

export async function fetchAggregateSeries(
  stateName: string | null,
  latestWeek: string,
  options?: FetchJsonOptions,
): Promise<Record<Pathogen, PathogenSeries>> {
  const rows = await fetchJson(
    aggregateSeriesUrl(stateName, latestWeek),
    AggregateRowsSchema,
    options,
  );
  return seriesFromAggregates(rows, latestWeek);
}

/** Every reporting week from oldest to `latestWeek`, so gaps render as gaps. */
export function weekRange(latestWeek: string, weeks = HISTORY_WEEKS): string[] {
  return Array.from({ length: weeks }, (_, i) => addDays(latestWeek, -7 * (weeks - 1 - i)));
}

export function buildSeries(
  pathogen: Pathogen,
  byWeek: ReadonlyMap<string, { value: number | null; sites: number; level?: LevelOrNone }>,
  latestWeek: string,
): PathogenSeries {
  const points: WeekPoint[] = weekRange(latestWeek).map((week) => {
    const entry = byWeek.get(week);
    const value = entry?.value ?? null;
    return {
      week,
      value: value == null ? null : Math.round(value * 100) / 100,
      level: entry?.level ?? classifyWval(pathogen, value),
      sites: entry?.sites ?? 0,
    };
  });
  const withData = points.filter((p) => p.value != null);
  if (withData.length === 0) return { ...emptySeries(pathogen), points };
  const latest = withData[withData.length - 1] ?? null;
  // Week-over-week only compares consecutive weeks: a gap means "unknown", not a trend.
  const previous = latest
    ? (points.find((p) => p.week === addDays(latest.week, -7)) ?? null)
    : null;
  const prev = previous?.value != null ? previous : null;
  return {
    pathogen,
    points,
    latest,
    previous: prev,
    trend: trendOf(latest?.value ?? null, prev?.value ?? null, latest?.level, prev?.level),
    changePct: percentChange(latest?.value ?? null, prev?.value ?? null),
  };
}

export function seriesFromAggregates(
  rows: readonly AggregateRow[],
  latestWeek: string,
): Record<Pathogen, PathogenSeries> {
  const grouped = new Map<Pathogen, Map<string, { value: number | null; sites: number }>>();
  for (const row of rows) {
    const pathogen = pathogenFromTarget(row.pathogen_target);
    if (!pathogen) continue;
    const map = grouped.get(pathogen) ?? new Map();
    map.set(row.week_end, { value: row.wval, sites: row.sites });
    grouped.set(pathogen, map);
  }
  return Object.fromEntries(
    PATHOGENS.map((p) => [p, buildSeries(p, grouped.get(p) ?? new Map(), latestWeek)]),
  ) as Record<Pathogen, PathogenSeries>;
}

/* ------------------------------------------------------------------ */
/* National map                                                        */
/* ------------------------------------------------------------------ */

const MapRowSchema = AggregateRowSchema.extend({ state_territory: z.string() });
const MapRowsSchema = z.array(MapRowSchema);
export type MapRow = z.infer<typeof MapRowSchema>;

export function nationalMapUrl(latestWeek: string): string {
  return sodaUrl("wval", {
    select:
      "state_territory, pathogen_target, week_end, median(site_wval) as wval, count(site_wval) as sites",
    where: `week_end >= ${soqlString(addDays(latestWeek, -7))}`,
    group: "state_territory, pathogen_target, week_end",
    limit: 5000,
  });
}

export function nationalMapFromRows(
  rows: readonly MapRow[],
  latestWeek: string,
  cdcUpdated: string | null,
  generatedAt: string,
): NationalMap {
  const previousWeek = addDays(latestWeek, -7);
  const cells = new Map<string, { current?: MapRow; previous?: MapRow }>();
  for (const row of rows) {
    const state = stateByName(row.state_territory);
    const pathogen = pathogenFromTarget(row.pathogen_target);
    if (!state || !pathogen) continue;
    const key = `${state.code}|${pathogen}`;
    const cell = cells.get(key) ?? {};
    if (row.week_end === latestWeek) cell.current = row;
    else if (row.week_end === previousWeek) cell.previous = row;
    cells.set(key, cell);
  }
  const states: NationalMap["states"] = {};
  for (const [key, cell] of cells) {
    const [code = "", pathogenRaw = ""] = key.split("|");
    const pathogen = pathogenRaw as Pathogen;
    if (!cell.current) continue;
    const value = cell.current.wval;
    const level = classifyWval(pathogen, value);
    const prevValue = cell.previous?.wval ?? null;
    const entry: StateMapEntry = {
      value: value == null ? null : Math.round(value * 100) / 100,
      level,
      sites: cell.current.sites,
      trend: trendOf(value, prevValue, level, classifyWval(pathogen, prevValue)),
    };
    states[code] = { ...states[code], [pathogen]: entry };
  }
  return { version: 1, generatedAt, weekEnd: latestWeek, cdcUpdated, states };
}

export async function fetchNationalMap(options?: FetchJsonOptions): Promise<NationalMap> {
  const { weekEnd, cdcUpdated } = await fetchLatestWeek(options);
  if (!weekEnd) throw new Error("CDC returned no wastewater weeks.");
  const rows = await fetchJson(nationalMapUrl(weekEnd), MapRowsSchema, options);
  return nationalMapFromRows(rows, weekEnd, cdcUpdated, new Date().toISOString());
}

/* ------------------------------------------------------------------ */
/* Counties                                                            */
/* ------------------------------------------------------------------ */

const CountyRowsSchema = z.array(
  z.object({ counties_served: z.string().optional(), sites: numeric }),
);

export function stateCountiesUrl(stateName: string, latestWeek: string): string {
  return sodaUrl("wval", {
    select: "counties_served, count(site) as sites",
    where: `state_territory = ${soqlString(stateName)} AND week_end >= ${soqlString(addDays(latestWeek, -7 * 7))}`,
    group: "counties_served",
    limit: 5000,
  });
}

/** CDC lists every county a sewershed serves as "A, B, C"; split and de-duplicate. */
export function splitCounties(value: string | undefined | null): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

/** Counties with at least one site reporting in the last eight weeks, alphabetically. */
export async function fetchStateCounties(
  stateName: string,
  latestWeek: string,
  options?: FetchJsonOptions,
): Promise<string[]> {
  const rows = await fetchJson(stateCountiesUrl(stateName, latestWeek), CountyRowsSchema, options);
  const names = new Set<string>();
  for (const row of rows) for (const c of splitCounties(row.counties_served)) names.add(c);
  return [...names].sort((a, b) => a.localeCompare(b));
}

const SiteRowSchema = z.object({
  site: z.string(),
  counties_served: z.string().optional(),
  population_served: optionalNumeric,
  source: z.string().optional(),
  site_wval: optionalNumeric,
  site_wval_category: z.string().optional(),
  week_end: isoDate,
  pathogen_target: z.string(),
});
const SiteRowsSchema = z.array(SiteRowSchema);
export type SiteRow = z.infer<typeof SiteRowSchema>;

export function countySitesUrl(stateName: string, county: string, latestWeek: string): string {
  const since = addDays(latestWeek, -7 * (HISTORY_WEEKS - 1));
  return sodaUrl("wval", {
    select:
      "site, counties_served, population_served, source, site_wval, site_wval_category, week_end, pathogen_target",
    where: [
      `state_territory = ${soqlString(stateName)}`,
      `week_end >= ${soqlString(since)}`,
      // Broad LIKE on the server, exact match on the client (see countyFromSiteRows).
      `counties_served like ${soqlString(`%${county.replace(/[%_]/g, "")}%`)}`,
    ].join(" AND "),
    order: "week_end",
    limit: 20000,
  });
}

export function countyFromSiteRows(
  rows: readonly SiteRow[],
  county: string,
  latestWeek: string,
): { series: Record<Pathogen, PathogenSeries>; sites: SiteInfo[] } {
  const target = county.toLowerCase();
  const matching = rows.filter((row) =>
    splitCounties(row.counties_served).some((c) => c.toLowerCase() === target),
  );
  const perWeek = new Map<Pathogen, Map<string, number[]>>();
  const sites = new Map<string, SiteInfo & { lastWeek: Partial<Record<Pathogen, string>> }>();
  for (const row of matching) {
    const pathogen = pathogenFromTarget(row.pathogen_target);
    if (!pathogen) continue;
    if (row.site_wval != null) {
      const weeks = perWeek.get(pathogen) ?? new Map<string, number[]>();
      const list = weeks.get(row.week_end) ?? [];
      list.push(row.site_wval);
      weeks.set(row.week_end, list);
      perWeek.set(pathogen, weeks);
    }
    const site = sites.get(row.site) ?? {
      id: row.site,
      counties: row.counties_served ?? "",
      population: row.population_served,
      source: row.source ?? null,
      levels: {},
      lastWeek: {},
    };
    // Keep the CDC category from each site's most recent week for this pathogen.
    const seen = site.lastWeek[pathogen];
    if (!seen || row.week_end >= seen) {
      site.lastWeek[pathogen] = row.week_end;
      site.levels[pathogen] = parseCdcLevel(row.site_wval_category);
      site.population = row.population_served ?? site.population;
    }
    sites.set(row.site, site);
  }
  const series = Object.fromEntries(
    PATHOGENS.map((p) => {
      const weeks = perWeek.get(p) ?? new Map<string, number[]>();
      const byWeek = new Map(
        [...weeks].map(([week, values]) => [week, { value: median(values), sites: values.length }]),
      );
      return [p, buildSeries(p, byWeek, latestWeek)];
    }),
  ) as Record<Pathogen, PathogenSeries>;
  const siteList = [...sites.values()]
    .map(({ lastWeek: _lastWeek, ...site }) => site)
    .sort((a, b) => (b.population ?? 0) - (a.population ?? 0));
  return { series, sites: siteList };
}

export async function fetchCounty(
  stateName: string,
  county: string,
  latestWeek: string,
  options?: FetchJsonOptions,
): Promise<{ series: Record<Pathogen, PathogenSeries>; sites: SiteInfo[] }> {
  const rows = await fetchJson(
    countySitesUrl(stateName, county, latestWeek),
    SiteRowsSchema,
    options,
  );
  return countyFromSiteRows(rows, county, latestWeek);
}
