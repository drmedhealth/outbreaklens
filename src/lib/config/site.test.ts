import { describe, expect, it } from "vitest";

import { DEFAULT_SITE_URL, resolveSiteUrl } from "./site";

describe("resolveSiteUrl", () => {
  it("serves OutbreakLens from episurveillance.com by default", () => {
    expect(DEFAULT_SITE_URL).toBe("https://episurveillance.com");
  });

  it("defaults to the configured domain", () => {
    expect(resolveSiteUrl(undefined, "production")).toBe(DEFAULT_SITE_URL);
  });

  it("honours NEXT_PUBLIC_SITE_URL and trims trailing slashes", () => {
    expect(resolveSiteUrl("https://health.example.gov/", "production")).toBe(
      "https://health.example.gov",
    );
  });

  it("never ships a localhost URL in production", () => {
    expect(resolveSiteUrl("http://localhost:3201", "production")).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl("http://localhost:3201", "development")).toBe("http://localhost:3201");
  });
});
