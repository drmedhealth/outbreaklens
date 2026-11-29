import { describe, expect, it } from "vitest";

import type { PathogenSeries, WeekPoint } from "@/lib/data/model";
import { parsePlaceId } from "@/lib/data/model";

import { buildSummary, joinList, summaryToText, wastewaterSentence } from "./deterministic";
import { checkAiText } from "./prompt";

function series(
  pathogen: PathogenSeries["pathogen"],
  latest: WeekPoint | null,
  trend: PathogenSeries["trend"],
): PathogenSeries {
  return {
    pathogen,
    points: latest ? [latest] : [],
    latest,
    previous: null,
    trend,
    changePct: null,
  };
}

const county = parsePlaceId("CA:Los Angeles");
if (!county) throw new Error("fixture");

describe("wastewaterSentence", () => {
  it("states level and direction in plain language", () => {
    const s = series("flu", { week: "2026-11-14", value: 12, level: "high", sites: 4 }, "up");
    expect(wastewaterSentence(s, "flu", county, "2026-11-14")).toBe(
      "Wastewater viral activity for influenza A in Los Angeles County is HIGH and rising compared with last week (4 reporting sites).",
    );
  });

  it("says clearly when there is no data", () => {
    expect(wastewaterSentence(series("rsv", null, "unknown"), "rsv", county, "2026-11-14")).toBe(
      "No wastewater data for RSV were reported for Los Angeles County in the last six months.",
    );
  });

  it("flags data older than the latest CDC week", () => {
    const s = series("covid", { week: "2026-10-31", value: 3, level: "low", sites: 1 }, "steady");
    expect(wastewaterSentence(s, "covid", county, "2026-11-14")).toContain(
      "(1 reporting site). These are the most recent data, from the week ending Oct 31, 2026.",
    );
  });
});

describe("buildSummary", () => {
  const wastewater = {
    covid: series("covid", { week: "2026-11-14", value: 6, level: "moderate", sites: 4 }, "down"),
    flu: series("flu", { week: "2026-11-14", value: 6, level: "moderate", sites: 4 }, "up"),
    rsv: series("rsv", { week: "2026-11-14", value: 1, level: "very-low", sites: 4 }, "steady"),
  } as const;

  it("names every virus tied at the highest level", () => {
    const summary = buildSummary({
      place: county,
      nationalWeekEnd: "2026-11-14",
      wastewater,
      hospital: null,
    });
    expect(summary.headline).toBe(
      "This week in Los Angeles County: wastewater activity is highest for COVID-19 and influenza A (MODERATE).",
    );
    expect(summary.prevention).toHaveLength(1);
  });

  it("adds extra precautions wording only when a level is high", () => {
    const high = {
      ...wastewater,
      covid: series("covid", { week: "2026-11-14", value: 12, level: "very-high", sites: 4 }, "up"),
    };
    const summary = buildSummary({
      place: county,
      nationalWeekEnd: "2026-11-14",
      wastewater: high,
      hospital: null,
    });
    expect(summary.prevention).toHaveLength(2);
    expect(summary.prevention.join(" ")).toContain("higher risk of severe illness");
  });

  it("respects the pathogen filter", () => {
    const summary = buildSummary({
      place: county,
      nationalWeekEnd: "2026-11-14",
      wastewater,
      hospital: null,
      pathogens: ["rsv"],
    });
    expect(summary.lines).toHaveLength(1);
    expect(summary.lines[0]).toContain("RSV");
  });

  it("never uses diagnosis, dosing or fear language", () => {
    const text = summaryToText(
      buildSummary({ place: county, nationalWeekEnd: "2026-11-14", wastewater, hospital: null }),
    );
    expect(checkAiText(text)).toEqual({ ok: true });
    expect(text).toContain("not medical advice");
  });
});

describe("helpers", () => {
  it("joins lists naturally", () => {
    expect(joinList(["a"])).toBe("a");
    expect(joinList(["a", "b", "c"])).toBe("a, b and c");
  });

  it("rejects AI text that breaks the wording rules", () => {
    expect(
      checkAiText("You probably have the flu and should take 75 mg of something every day.").ok,
    ).toBe(false);
    expect(checkAiText("short").ok).toBe(false);
  });
});
