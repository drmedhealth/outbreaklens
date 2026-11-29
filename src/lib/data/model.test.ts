import { describe, expect, it } from "vitest";

import { hospitalFromRows } from "./respiratory";
import { countyLabel, parsePlaceId, placeHref, placeSlug } from "./model";

describe("place ids", () => {
  it("parses nation, state and county ids", () => {
    expect(parsePlaceId("us")?.kind).toBe("nation");
    expect(parsePlaceId("ca")).toMatchObject({ kind: "state", id: "CA", name: "California" });
    expect(parsePlaceId("CA:Los Angeles")).toMatchObject({
      kind: "county",
      id: "CA:Los Angeles",
      name: "Los Angeles County, CA",
      county: "Los Angeles",
    });
  });

  it("rejects unknown places", () => {
    expect(parsePlaceId("ZZ")).toBeNull();
    expect(parsePlaceId("")).toBeNull();
    expect(parsePlaceId(null)).toBeNull();
  });

  it("keeps county-equivalent suffixes", () => {
    expect(countyLabel("Orleans Parish")).toBe("Orleans Parish");
    expect(countyLabel("Dane")).toBe("Dane County");
  });

  it("builds file slugs and links", () => {
    expect(placeSlug("CA:Los Angeles")).toBe("ca--los-angeles");
    expect(placeSlug("US")).toBe("us");
    const county = parsePlaceId("CA:Los Angeles");
    expect(county && placeHref(county)).toBe("/county/?state=CA&name=Los%20Angeles");
  });
});

describe("hospitalFromRows", () => {
  it("parses NHSN rates and CDC levels, oldest first", () => {
    const { weekEnd, series } = hospitalFromRows([
      {
        jurisdiction: "CA",
        weekendingdate: "2026-11-14",
        totalconfc19newadmper100k: 1.61,
        totalconfflunewadmper100k: 4.65,
        totalconfrsvnewadmper100k: 0.28,
        totalconfc19newadmper100klevel: "Very Low",
        totalconfflunewadmper100klevel: "Moderate",
        totalconfrsvnewadmper100klevel: "Very Low",
      },
      {
        jurisdiction: "CA",
        weekendingdate: "2026-11-07",
        totalconfc19newadmper100k: 1.6,
        totalconfflunewadmper100k: 3.1,
        totalconfrsvnewadmper100k: null,
        totalconfflunewadmper100klevel: "Low",
      },
    ]);
    expect(weekEnd).toBe("2026-11-14");
    expect(series.flu.points.map((p) => p.week)).toEqual(["2026-11-07", "2026-11-14"]);
    expect(series.flu.latest).toEqual({ week: "2026-11-14", rate: 4.65, level: "moderate" });
    expect(series.flu.trend).toBe("up");
    expect(series.covid.trend).toBe("steady");
    expect(series.rsv.trend).toBe("unknown");
  });
});
