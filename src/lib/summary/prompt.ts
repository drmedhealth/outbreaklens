import { LEVEL_LABEL, PATHOGEN_INFO, PATHOGENS, type Pathogen } from "@/lib/data/levels";
import type { PlaceSnapshot } from "@/lib/data/model";

import { placePhrase } from "./deterministic";

/**
 * Prompt for "Explain this week". The model only ever sees aggregate public numbers from the
 * snapshot (no viewer data exists). The rules mirror the product's wording policy so AI text
 * reads like the deterministic summary: community levels and trends, never personal advice.
 */
export const SYSTEM_PROMPT = `You write short weekly public-health summaries for a community dashboard built on CDC open data (wastewater viral activity levels and hospital admission rates for COVID-19, influenza and RSV).

Rules:
- Describe community levels and trends only, using the data provided. Never invent numbers, places or dates. If something is missing, say the data are not available.
- Plain language for a general audience, about 8th-grade reading level. 110 to 170 words. No headings, no bullet points, no emoji. Two or three short paragraphs.
- Calm and factual. No fear language (avoid words such as "alarming", "surge", "outbreak", "dangerous", "skyrocketing").
- No individual medical advice, no diagnosis, no treatment or medication advice, nothing about what a specific person "has".
- You may mention CDC's general prevention steps: staying up to date with vaccines, testing when sick, staying home when sick, handwashing, ventilation, and that people at higher risk may choose extra precautions such as masks when levels are high.
- Explain briefly that wastewater data show community trends earlier than clinical data and do not count individual cases.
- End with: "This is community-level public-health information, not medical advice."`;

export function promptPayload(snapshot: PlaceSnapshot, pathogens: readonly Pathogen[] = PATHOGENS) {
  return {
    place: placePhrase(snapshot.place),
    placeType: snapshot.place.kind,
    latestCdcWeekEnding: snapshot.wastewater.weekEnd,
    wastewater: pathogens.map((p) => {
      const s = snapshot.wastewater.series[p];
      return {
        virus: PATHOGEN_INFO[p].noun,
        latestWeek: s?.latest?.week ?? null,
        level: s?.latest ? LEVEL_LABEL[s.latest.level] : "No data",
        wval: s?.latest?.value ?? null,
        previousWval: s?.previous?.value ?? null,
        weekOverWeek: s?.trend ?? "unknown",
        reportingSites: s?.latest?.sites ?? 0,
        last8Weeks: (s?.points ?? []).slice(-8).map((pt) => ({ week: pt.week, wval: pt.value })),
      };
    }),
    hospitalAdmissions: snapshot.hospital
      ? {
          scope: snapshot.place.kind === "county" ? "statewide" : "same area",
          jurisdiction: snapshot.hospital.jurisdiction,
          viruses: pathogens.map((p) => {
            const s = snapshot.hospital?.series[p];
            return {
              virus: PATHOGEN_INFO[p].clinicalNoun,
              week: s?.latest?.week ?? null,
              per100k: s?.latest?.rate ?? null,
              level: s?.latest ? LEVEL_LABEL[s.latest.level] : "No data",
              trend: s?.trend ?? "unknown",
            };
          }),
        }
      : null,
    deterministicSummary: snapshot.summary.deterministic,
  };
}

export function userPrompt(snapshot: PlaceSnapshot, pathogens?: readonly Pathogen[]): string {
  return `Write this week's summary from this data (JSON):\n\n${JSON.stringify(promptPayload(snapshot, pathogens), null, 2)}`;
}

/** Phrases that would break the wording policy. Matching text is rejected, never shown. */
const BLOCKED_PATTERNS: readonly RegExp[] = [
  /\bdiagnos/i,
  // "you have COVID" is a diagnosis; "test if you have symptoms" is fine.
  /\byou (?:probably |likely |may |might |could )?have (?:covid|the flu|flu|influenza|rsv|an? (?:infection|virus))/i,
  /\bprescri/i,
  /\bdos(?:e|age|ing)\b/i,
  /\b(?:mg|milligrams?)\b/i,
  /\balarming\b/i,
  /\bskyrocket/i,
];

export function checkAiText(text: string): { ok: true } | { ok: false; reason: string } {
  const trimmed = text.trim();
  if (trimmed.length < 40) return { ok: false, reason: "The summary was too short." };
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { ok: false, reason: "The summary did not follow the wording rules." };
    }
  }
  return { ok: true };
}
