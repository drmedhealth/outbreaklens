import { describe, expect, it } from "vitest";

import {
  WVAL_CUTOFFS,
  classifyWval,
  levelRank,
  median,
  parseCdcLevel,
  parsePathogenList,
  pathogenFromTarget,
  percentChange,
  trendOf,
} from "./levels";

describe("WVAL cut-offs", () => {
  it("pins the CDC cut-offs verified against CDC's own site categories", () => {
    expect(WVAL_CUTOFFS).toEqual({
      covid: [2.6, 4.9, 7.9, 11.6],
      flu: [2.4, 5.5, 10.2, 15.6],
      rsv: [1.7, 3.4, 5.4, 8.1],
    });
  });

  it.each([
    ["covid", 2.6, "very-low"],
    ["covid", 2.61, "low"],
    ["covid", 4.91, "moderate"],
    ["covid", 8.12, "high"],
    ["covid", 24.03, "very-high"],
    ["flu", 1, "very-low"],
    ["flu", 7.73, "moderate"],
    ["flu", 15.61, "very-high"],
    ["rsv", 1.64, "very-low"],
    ["rsv", 5.54, "high"],
  ] as const)("classifies %s WVAL %s as %s", (pathogen, value, level) => {
    expect(classifyWval(pathogen, value)).toBe(level);
  });

  it("treats missing or invalid values as no data, never as low", () => {
    expect(classifyWval("covid", null)).toBe("no-data");
    expect(classifyWval("covid", undefined)).toBe("no-data");
    expect(classifyWval("covid", Number.NaN)).toBe("no-data");
    expect(classifyWval("covid", -1)).toBe("no-data");
  });
});

describe("parseCdcLevel", () => {
  it("maps CDC category strings", () => {
    expect(parseCdcLevel("Very Low")).toBe("very-low");
    expect(parseCdcLevel("Very High")).toBe("very-high");
    expect(parseCdcLevel(" moderate ")).toBe("moderate");
    expect(parseCdcLevel("Data Unavailable")).toBe("no-data");
    expect(parseCdcLevel(undefined)).toBe("no-data");
  });

  it("ranks levels 0-5", () => {
    expect(levelRank("no-data")).toBe(0);
    expect(levelRank("very-low")).toBe(1);
    expect(levelRank("very-high")).toBe(5);
  });
});

describe("pathogens", () => {
  it("maps NWSS targets", () => {
    expect(pathogenFromTarget("SARS-CoV-2")).toBe("covid");
    expect(pathogenFromTarget("Influenza A virus")).toBe("flu");
    expect(pathogenFromTarget("RSV")).toBe("rsv");
    expect(pathogenFromTarget("Mpox")).toBeNull();
  });

  it("parses embed pathogen lists, dropping unknown values", () => {
    expect(parsePathogenList("rsv, covid")).toEqual(["covid", "rsv"]);
    expect(parsePathogenList("measles")).toEqual(["covid", "flu", "rsv"]);
    expect(parsePathogenList(null)).toEqual(["covid", "flu", "rsv"]);
  });
});

describe("median", () => {
  it("handles odd, even and empty lists", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe("trendOf", () => {
  it("needs both weeks", () => {
    expect(trendOf(5, null)).toBe("unknown");
  });

  it("calls small moves steady", () => {
    expect(trendOf(1.2, 1.0)).toBe("steady"); // +20% but only 0.2 units
    expect(trendOf(10.5, 10)).toBe("steady"); // 0.5 units but only 5%
  });

  it("detects rises and falls", () => {
    expect(trendOf(8, 6)).toBe("up");
    expect(trendOf(4, 6)).toBe("down");
  });

  it("treats a category change as a direction", () => {
    expect(trendOf(8.0, 7.8, "high", "moderate")).toBe("up");
  });

  it("computes percent change", () => {
    expect(percentChange(6, 4)).toBe(50);
    expect(percentChange(6, 0)).toBeNull();
  });
});
