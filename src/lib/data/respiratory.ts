import { z } from "zod";

import { soqlString, sodaUrl } from "./datasets";
import { PATHOGENS, levelRank, parseCdcLevel, type Pathogen, type Trend } from "./levels";
import type { HospitalPoint, HospitalSeries, PositivityPoint } from "./model";
import { fetchJson, isoDate, numeric, optionalNumeric, type FetchJsonOptions } from "./soda";

/* ------------------------------------------------------------------ */
/* NHSN hospital admissions (state and national)                       */
/* ------------------------------------------------------------------ */

const HospitalRowSchema = z.object({
  jurisdiction: z.string(),
  weekendingdate: isoDate,
  totalconfc19newadmper100k: optionalNumeric,
  totalconfflunewadmper100k: optionalNumeric,
  totalconfrsvnewadmper100k: optionalNumeric,
  totalconfc19newadmper100klevel: z.string().optional(),
  totalconfflunewadmper100klevel: z.string().optional(),
  totalconfrsvnewadmper100klevel: z.string().optional(),
});
const HospitalRowsSchema = z.array(HospitalRowSchema);
export type HospitalRow = z.infer<typeof HospitalRowSchema>;

export const HOSPITAL_WEEKS = 26;

export function hospitalUrl(jurisdiction: string): string {
  return sodaUrl("hospital", {
    where: `jurisdiction = ${soqlString(jurisdiction)}`,
    order: "weekendingdate DESC",
    limit: HOSPITAL_WEEKS,
  });
}

const FIELDS: Readonly<Record<Pathogen, { rate: keyof HospitalRow; level: keyof HospitalRow }>> = {
  covid: { rate: "totalconfc19newadmper100k", level: "totalconfc19newadmper100klevel" },
  flu: { rate: "totalconfflunewadmper100k", level: "totalconfflunewadmper100klevel" },
  rsv: { rate: "totalconfrsvnewadmper100k", level: "totalconfrsvnewadmper100klevel" },
};

function hospitalTrend(points: readonly HospitalPoint[]): Trend {
  const withData = points.filter((p) => p.rate != null);
  const latest = withData[withData.length - 1];
  const previous = withData[withData.length - 2];
  if (!latest || !previous || latest.rate == null || previous.rate == null) return "unknown";
  const diff = levelRank(latest.level) - levelRank(previous.level);
  if (diff !== 0 && latest.level !== "no-data" && previous.level !== "no-data") {
    return diff > 0 ? "up" : "down";
  }
  const delta = latest.rate - previous.rate;
  // Rates are per 100k; small absolute moves at low rates are noise.
  if (Math.abs(delta) < 0.2) return "steady";
  const relative = previous.rate === 0 ? 1 : delta / previous.rate;
  if (relative >= 0.15) return "up";
  if (relative <= -0.15) return "down";
  return "steady";
}

export function hospitalFromRows(rows: readonly HospitalRow[]): {
  weekEnd: string | null;
  series: Record<Pathogen, HospitalSeries>;
} {
  const ascending = [...rows].sort((a, b) => a.weekendingdate.localeCompare(b.weekendingdate));
  const series = Object.fromEntries(
    PATHOGENS.map((pathogen) => {
      const field = FIELDS[pathogen];
      const points: HospitalPoint[] = ascending.map((row) => {
        const rate = row[field.rate];
        const level = row[field.level];
        return {
          week: row.weekendingdate,
          rate: typeof rate === "number" ? rate : null,
          level: parseCdcLevel(typeof level === "string" ? level : null),
        };
      });
      const latest = [...points].reverse().find((p) => p.rate != null) ?? null;
      return [pathogen, { pathogen, points, latest, trend: hospitalTrend(points) }];
    }),
  ) as Record<Pathogen, HospitalSeries>;
  return { weekEnd: ascending[ascending.length - 1]?.weekendingdate ?? null, series };
}

export async function fetchHospital(
  jurisdiction: string,
  options?: FetchJsonOptions,
): Promise<{
  jurisdiction: string;
  weekEnd: string | null;
  series: Record<Pathogen, HospitalSeries>;
}> {
  const rows = await fetchJson(hospitalUrl(jurisdiction), HospitalRowsSchema, options);
  return { jurisdiction, ...hospitalFromRows(rows) };
}

/* ------------------------------------------------------------------ */
/* NREVSS national test positivity                                     */
/* ------------------------------------------------------------------ */

const PositivityRowsSchema = z.array(
  z.object({ week_end: isoDate, pathogen: z.string(), percent_test_positivity: numeric }),
);

const POSITIVITY_PATHOGEN: Readonly<Record<string, Pathogen>> = {
  "COVID-19": "covid",
  Influenza: "flu",
  RSV: "rsv",
};

export function positivityUrl(): string {
  return sodaUrl("positivity", { order: "week_end DESC", limit: HOSPITAL_WEEKS * 3 });
}

export async function fetchPositivity(
  options?: FetchJsonOptions,
): Promise<Record<Pathogen, PositivityPoint[]>> {
  const rows = await fetchJson(positivityUrl(), PositivityRowsSchema, options);
  const out: Record<Pathogen, PositivityPoint[]> = { covid: [], flu: [], rsv: [] };
  for (const row of rows) {
    const pathogen = POSITIVITY_PATHOGEN[row.pathogen];
    if (pathogen) out[pathogen].push({ week: row.week_end, percent: row.percent_test_positivity });
  }
  for (const p of PATHOGENS) out[p].sort((a, b) => a.week.localeCompare(b.week));
  return out;
}
