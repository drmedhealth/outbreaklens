import { describe, expect, it, vi } from "vitest";

import { aggregateSeriesUrl } from "./wastewater";
import {
  addDays,
  countyFromSiteRows,
  fetchAggregateSeries,
  nationalMapFromRows,
  seriesFromAggregates,
  splitCounties,
  weekRange,
} from "./wastewater";
import { DataError, fetchJson } from "./soda";
import { z } from "zod";

const LATEST = "2026-11-14";

describe("dates", () => {
  it("adds days in UTC", () => {
    expect(addDays(LATEST, -7)).toBe("2026-11-07");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("lists 26 weekly points ending at the latest week", () => {
    const weeks = weekRange(LATEST);
    expect(weeks).toHaveLength(26);
    expect(weeks.at(-1)).toBe(LATEST);
    expect(weeks[0]).toBe(addDays(LATEST, -175));
  });
});

describe("seriesFromAggregates", () => {
  const rows = [
    { pathogen_target: "SARS-CoV-2", week_end: "2026-11-07", wval: 9.02, sites: 70 },
    { pathogen_target: "SARS-CoV-2", week_end: LATEST, wval: 8.12, sites: 70 },
    { pathogen_target: "RSV", week_end: LATEST, wval: 1.64, sites: 70 },
    { pathogen_target: "Mpox", week_end: LATEST, wval: 99, sites: 1 },
  ];
  const series = seriesFromAggregates(rows, LATEST);

  it("builds latest, previous, level and trend", () => {
    expect(series.covid.latest).toEqual({ week: LATEST, value: 8.12, level: "high", sites: 70 });
    expect(series.covid.previous?.value).toBe(9.02);
    expect(series.covid.trend).toBe("steady");
    expect(series.covid.changePct).toBeCloseTo(-9.98, 1);
  });

  it("keeps gaps as null and never invents a comparison", () => {
    expect(series.rsv.points.filter((p) => p.value != null)).toHaveLength(1);
    expect(series.rsv.trend).toBe("unknown");
  });

  it("returns an empty series for a virus with no rows", () => {
    expect(series.flu.latest).toBeNull();
    expect(series.flu.points).toHaveLength(26);
    expect(series.flu.points.every((p) => p.level === "no-data")).toBe(true);
  });
});

describe("nationalMapFromRows", () => {
  it("keys states by code and compares with the previous week", () => {
    const map = nationalMapFromRows(
      [
        {
          state_territory: "California",
          pathogen_target: "Influenza A virus",
          week_end: LATEST,
          wval: 7.73,
          sites: 70,
        },
        {
          state_territory: "California",
          pathogen_target: "Influenza A virus",
          week_end: "2026-11-07",
          wval: 4.1,
          sites: 69,
        },
        {
          state_territory: "Atlantis",
          pathogen_target: "RSV",
          week_end: LATEST,
          wval: 3,
          sites: 1,
        },
      ],
      LATEST,
      "2026-11-20",
      "2026-11-28T00:00:00.000Z",
    );
    expect(map.states.CA?.flu).toEqual({ value: 7.73, level: "moderate", sites: 70, trend: "up" });
    expect(Object.keys(map.states)).toEqual(["CA"]);
  });
});

describe("counties", () => {
  it("splits CDC county lists", () => {
    expect(splitCounties("Los Angeles, Ventura")).toEqual(["Los Angeles", "Ventura"]);
    expect(splitCounties(undefined)).toEqual([]);
  });

  it("matches counties exactly and takes the median of sites", () => {
    const base = {
      population_served: 1000,
      source: "State_Territory",
      pathogen_target: "SARS-CoV-2",
      week_end: LATEST,
    };
    const { series, sites } = countyFromSiteRows(
      [
        {
          ...base,
          site: "ID:1",
          counties_served: "Los Angeles, Ventura",
          site_wval: 4,
          site_wval_category: "Low",
        },
        {
          ...base,
          site: "ID:2",
          counties_served: "Los Angeles",
          site_wval: 6,
          site_wval_category: "Moderate",
        },
        // "East Los Angeles" must not match "Los Angeles".
        {
          ...base,
          site: "ID:3",
          counties_served: "East Los Angeles",
          site_wval: 50,
          site_wval_category: "Very High",
        },
      ],
      "Los Angeles",
      LATEST,
    );
    expect(series.covid.latest?.value).toBe(5);
    expect(series.covid.latest?.sites).toBe(2);
    expect(sites.map((s) => s.id).sort()).toEqual(["ID:1", "ID:2"]);
    expect(sites.find((s) => s.id === "ID:2")?.levels.covid).toBe("moderate");
  });
});

describe("SODA queries", () => {
  it("escapes quotes in state names", () => {
    const url = decodeURIComponent(aggregateSeriesUrl("O'State", LATEST));
    expect(url).toContain("state_territory = 'O''State'");
    expect(url).toContain("median(site_wval)");
  });

  it("parses Socrata string numbers through fetchAggregateSeries", async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json([
        {
          pathogen_target: "SARS-CoV-2",
          week_end: `${LATEST}T00:00:00.000`,
          wval: "3.5",
          sites: "12",
        },
      ]),
    );
    const series = await fetchAggregateSeries("California", LATEST, { fetchImpl });
    expect(series.covid.latest).toMatchObject({ value: 3.5, sites: 12, level: "low" });
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("turns schema drift into a DataError", async () => {
    const fetchImpl = async () => Response.json([{ nope: true }]);
    await expect(
      fetchJson("https://x", z.array(z.object({ a: z.string() })), { fetchImpl }),
    ).rejects.toBeInstanceOf(DataError);
  });

  it("reports HTTP errors with their status", async () => {
    const fetchImpl = async () => new Response("down", { status: 503 });
    await expect(fetchJson("https://x", z.unknown(), { fetchImpl })).rejects.toMatchObject({
      kind: "http",
      status: 503,
    });
  });
});
