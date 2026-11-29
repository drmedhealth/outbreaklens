import {
  LEVEL_LABEL,
  PATHOGEN_INFO,
  PATHOGENS,
  levelRank,
  type LevelOrNone,
  type Pathogen,
  type Trend,
} from "@/lib/data/levels";
import {
  countyLabel,
  type HospitalSeries,
  type PathogenSeries,
  type Place,
} from "@/lib/data/model";
import { stateByCode } from "@/lib/data/states";
import { formatWeek } from "@/lib/utils/format";

export interface SummaryInput {
  place: Place;
  /** Latest week CDC has published nationally; older place data is called out as such. */
  nationalWeekEnd: string | null;
  wastewater: Partial<Record<Pathogen, PathogenSeries>>;
  hospital: { jurisdiction: string; series: Partial<Record<Pathogen, HospitalSeries>> } | null;
  pathogens?: readonly Pathogen[];
}

export interface Summary {
  headline: string;
  lines: string[];
  prevention: string[];
  disclaimer: string;
}

export const DISCLAIMER =
  "Community-level public-health information from CDC open data, not medical advice.";

export const PREVENTION_BASE =
  "CDC's everyday steps lower the spread of respiratory viruses: stay up to date with recommended vaccines, test if you have symptoms, stay home when you are sick, wash your hands and bring in fresh air.";

export const PREVENTION_ELEVATED =
  "When levels are high, people at higher risk of severe illness may choose extra precautions, such as wearing a mask in crowded indoor spaces. Anyone with questions about their own health can ask a healthcare provider.";

/** "Los Angeles County", "California", "the United States". */
export function placePhrase(place: Place): string {
  if (place.kind === "nation") return "the United States";
  if (place.kind === "county" && place.county) return countyLabel(place.county);
  return place.name;
}

const TREND_PHRASE: Readonly<Record<Trend, string>> = {
  up: "and rising compared with last week",
  down: "and falling compared with last week",
  steady: "and about the same as last week",
  unknown: "(there is no reading for the week before to compare with)",
};

/** Uppercase level, as public-health dashboards conventionally shout the category. */
export function levelWord(level: LevelOrNone): string {
  return LEVEL_LABEL[level].toUpperCase();
}

export function wastewaterSentence(
  series: PathogenSeries | undefined,
  pathogen: Pathogen,
  place: Place,
  nationalWeekEnd: string | null,
): string {
  const info = PATHOGEN_INFO[pathogen];
  const where = placePhrase(place);
  const latest = series?.latest;
  if (!series || !latest || latest.level === "no-data") {
    return `No wastewater data for ${info.noun} were reported for ${where} in the last six months.`;
  }
  const stale =
    nationalWeekEnd && latest.week < nationalWeekEnd
      ? ` These are the most recent data, from the week ending ${formatWeek(latest.week)}.`
      : "";
  const sites = latest.sites === 1 ? " (1 reporting site)" : ` (${latest.sites} reporting sites)`;
  return `Wastewater viral activity for ${info.noun} in ${where} is ${levelWord(latest.level)} ${TREND_PHRASE[series.trend]}${sites}.${stale}`;
}

const HOSPITAL_TREND: Readonly<Record<Trend, string>> = {
  up: ", higher than the week before",
  down: ", lower than the week before",
  steady: ", similar to the week before",
  unknown: "",
};

export function hospitalSentence(
  series: HospitalSeries | undefined,
  pathogen: Pathogen,
  place: Place,
  jurisdiction: string,
): string | null {
  const latest = series?.latest;
  if (!series || !latest || latest.rate == null || latest.level === "no-data") return null;
  const info = PATHOGEN_INFO[pathogen];
  const scope =
    place.kind === "county"
      ? `statewide in ${stateByCode(jurisdiction)?.name ?? jurisdiction}`
      : place.kind === "nation"
        ? "nationally"
        : `in ${place.name}`;
  const rate = latest.rate.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `New hospital admissions with ${info.clinicalNoun} ${scope} are ${levelWord(latest.level)} (${rate} per 100,000 people in the week ending ${formatWeek(latest.week)}${HOSPITAL_TREND[series.trend]}).`;
}

/** The highest current level and every pathogen at that level (ties are named together). */
export function highestLevel(
  wastewater: Partial<Record<Pathogen, PathogenSeries>>,
  pathogens: readonly Pathogen[],
): { pathogens: Pathogen[]; level: LevelOrNone } | null {
  let best: { pathogens: Pathogen[]; level: LevelOrNone } | null = null;
  for (const p of pathogens) {
    const level = wastewater[p]?.latest?.level ?? "no-data";
    if (level === "no-data") continue;
    if (!best || levelRank(level) > levelRank(best.level)) best = { pathogens: [p], level };
    else if (levelRank(level) === levelRank(best.level)) best.pathogens.push(p);
  }
  return best;
}

/** ["a"] -> "a", ["a","b"] -> "a and b", ["a","b","c"] -> "a, b and c". */
export function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1] ?? ""}`;
}

export function buildSummary(input: SummaryInput): Summary {
  const pathogens = input.pathogens?.length ? input.pathogens : PATHOGENS;
  const where = placePhrase(input.place);
  const top = highestLevel(input.wastewater, pathogens);

  const headline = !top
    ? `This week in ${where}: no recent wastewater data are available for the selected viruses.`
    : top.pathogens.length === pathogens.length && pathogens.length > 1
      ? `This week in ${where}: wastewater activity is ${levelWord(top.level)} for all ${pathogens.length} viruses tracked.`
      : `This week in ${where}: wastewater activity is highest for ${joinList(top.pathogens.map((p) => PATHOGEN_INFO[p].noun))} (${levelWord(top.level)}).`;

  const lines = pathogens.map((p) =>
    wastewaterSentence(input.wastewater[p], p, input.place, input.nationalWeekEnd),
  );
  if (input.hospital) {
    for (const p of pathogens) {
      const line = hospitalSentence(
        input.hospital.series[p],
        p,
        input.place,
        input.hospital.jurisdiction,
      );
      if (line) lines.push(line);
    }
  }

  const elevated = pathogens.some((p) => {
    const rank = levelRank(input.wastewater[p]?.latest?.level ?? "no-data");
    return rank >= levelRank("high");
  });
  const prevention = elevated ? [PREVENTION_BASE, PREVENTION_ELEVATED] : [PREVENTION_BASE];
  return { headline, lines, prevention, disclaimer: DISCLAIMER };
}

export function summaryToText(summary: Summary): string {
  return [summary.headline, ...summary.lines, ...summary.prevention, summary.disclaimer].join(" ");
}
