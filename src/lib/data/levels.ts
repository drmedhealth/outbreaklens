/**
 * Pathogens and CDC wastewater viral activity level (WVAL) categories.
 *
 * CDC publishes a WVAL and a category for every sampling site. It does not publish state or
 * county WVALs in the open-data API, so OutbreakLens aggregates sites the way CDC describes
 * for its own maps: the **median** of site WVALs. The aggregate is then categorised with the
 * same pathogen-specific cut-offs CDC applies to sites. Those cut-offs are not listed in the
 * dataset metadata; they were verified against CDC's own site categories (dataset atcp-73re,
 * every week since late 2024) and are pinned by unit tests. See docs/DATA.md.
 */
export const PATHOGENS = ["covid", "flu", "rsv"] as const;
export type Pathogen = (typeof PATHOGENS)[number];

export interface PathogenInfo {
  id: Pathogen;
  /** Short label for UI. */
  label: string;
  /** Plain-language name used in sentences. */
  noun: string;
  /** `pathogen_target` value in the NWSS dataset. */
  nwssTarget: string;
  /** Name of the virus CDC measures in wastewater. */
  virus: string;
  /** Hospital data (NHSN) and test positivity count all influenza, not only influenza A. */
  clinicalNoun: string;
}

export const PATHOGEN_INFO: Readonly<Record<Pathogen, PathogenInfo>> = {
  covid: {
    id: "covid",
    label: "COVID-19",
    noun: "COVID-19",
    nwssTarget: "SARS-CoV-2",
    virus: "SARS-CoV-2",
    clinicalNoun: "COVID-19",
  },
  flu: {
    id: "flu",
    label: "Flu A",
    noun: "influenza A",
    nwssTarget: "Influenza A virus",
    virus: "Influenza A virus",
    clinicalNoun: "flu",
  },
  rsv: {
    id: "rsv",
    label: "RSV",
    noun: "RSV",
    nwssTarget: "RSV",
    virus: "RSV",
    clinicalNoun: "RSV",
  },
};

export function pathogenFromTarget(target: string): Pathogen | null {
  for (const id of PATHOGENS) if (PATHOGEN_INFO[id].nwssTarget === target) return id;
  return null;
}

export function isPathogen(value: string): value is Pathogen {
  return (PATHOGENS as readonly string[]).includes(value);
}

/** Parses "covid,flu" style lists; unknown entries are dropped, order is normalised. */
export function parsePathogenList(value: string | null | undefined): Pathogen[] {
  if (!value) return [...PATHOGENS];
  const wanted = new Set(value.split(/[\s,]+/).map((v) => v.trim().toLowerCase()));
  const list = PATHOGENS.filter((p) => wanted.has(p));
  return list.length > 0 ? list : [...PATHOGENS];
}

export const LEVELS = ["very-low", "low", "moderate", "high", "very-high"] as const;
export type Level = (typeof LEVELS)[number];
/** `no-data` is kept separate so it can never be confused with a low level. */
export type LevelOrNone = Level | "no-data";

export const LEVEL_LABEL: Readonly<Record<LevelOrNone, string>> = {
  "very-low": "Very low",
  low: "Low",
  moderate: "Moderate",
  high: "High",
  "very-high": "Very high",
  "no-data": "No data",
};

/** 1-5 rank, used by the segmented level meter so the level never depends on colour alone. */
export function levelRank(level: LevelOrNone): number {
  return level === "no-data" ? 0 : LEVELS.indexOf(level) + 1;
}

/**
 * Upper bound (inclusive) of each category below "very high", per pathogen.
 * A WVAL above the last bound is "very high".
 */
export const WVAL_CUTOFFS: Readonly<Record<Pathogen, readonly [number, number, number, number]>> = {
  covid: [2.6, 4.9, 7.9, 11.6],
  flu: [2.4, 5.5, 10.2, 15.6],
  rsv: [1.7, 3.4, 5.4, 8.1],
};

export function classifyWval(pathogen: Pathogen, wval: number | null | undefined): LevelOrNone {
  if (wval == null || !Number.isFinite(wval) || wval < 0) return "no-data";
  const [vl, l, m, h] = WVAL_CUTOFFS[pathogen];
  if (wval <= vl) return "very-low";
  if (wval <= l) return "low";
  if (wval <= m) return "moderate";
  if (wval <= h) return "high";
  return "very-high";
}

/** Maps CDC's own category strings ("Very Low", "Data Unavailable", ...) to a level. */
export function parseCdcLevel(value: string | null | undefined): LevelOrNone {
  switch (value?.trim().toLowerCase()) {
    case "very low":
      return "very-low";
    case "low":
      return "low";
    case "moderate":
      return "moderate";
    case "high":
      return "high";
    case "very high":
      return "very-high";
    default:
      return "no-data";
  }
}

export function median(values: readonly number[]): number | null {
  const sorted = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  const hi = sorted[mid] ?? 0;
  if (sorted.length % 2 === 1) return hi;
  const lo = sorted[mid - 1] ?? hi;
  return (lo + hi) / 2;
}

export type Trend = "up" | "down" | "steady" | "unknown";

/**
 * Week-over-week direction. WVAL is noisy, so a change only counts as rising or falling when it
 * is at least 15% and at least 0.5 WVAL units, or when the category itself changed.
 */
export const TREND_RELATIVE = 0.15;
export const TREND_ABSOLUTE = 0.5;

export function trendOf(
  current: number | null,
  previous: number | null,
  currentLevel?: LevelOrNone,
  previousLevel?: LevelOrNone,
): Trend {
  if (current == null || previous == null) return "unknown";
  if (currentLevel && previousLevel && currentLevel !== "no-data" && previousLevel !== "no-data") {
    const diff = levelRank(currentLevel) - levelRank(previousLevel);
    if (diff > 0) return "up";
    if (diff < 0) return "down";
  }
  const delta = current - previous;
  if (Math.abs(delta) < TREND_ABSOLUTE) return "steady";
  if (previous === 0) return delta > 0 ? "up" : "steady";
  const relative = delta / previous;
  if (relative >= TREND_RELATIVE) return "up";
  if (relative <= -TREND_RELATIVE) return "down";
  return "steady";
}

/** Percent change, or null when not computable. */
export function percentChange(current: number | null, previous: number | null): number | null {
  if (current == null || previous == null || previous === 0) return null;
  return ((current - previous) / previous) * 100;
}
