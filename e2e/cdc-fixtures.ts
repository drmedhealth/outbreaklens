import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Page } from "@playwright/test";

interface FixtureFile {
  recordedAt: string;
  weekEnd: string;
  fixtures: Record<string, unknown>;
}

const file = JSON.parse(
  readFileSync(join(process.cwd(), "e2e", "fixtures", "cdc.json"), "utf8"),
) as FixtureFile;

/** Normalises percent-encoding differences between our URL builder and the browser. */
function key(url: string): string {
  return decodeURIComponent(url);
}
const byKey = new Map(Object.entries(file.fixtures).map(([url, body]) => [key(url), body]));

export const FIXTURE_WEEK = file.weekEnd;

/**
 * Answers every data.cdc.gov request from the recorded fixtures and fails loudly on any other
 * third-party request, which doubles as a check that the site talks to no one else.
 */
export async function useCdcFixtures(page: Page, unexpected: string[] = []): Promise<void> {
  await page.route("**/*", async (route) => {
    const url = route.request().url();
    const { hostname } = new URL(url);
    if (hostname === "localhost") return route.continue();
    if (hostname === "data.cdc.gov") {
      const body = byKey.get(key(url));
      if (body !== undefined) {
        return route.fulfill({
          json: body,
          headers: { "Access-Control-Allow-Origin": "*" },
        });
      }
      unexpected.push(url);
      return route.fulfill({ status: 404, json: { error: "no fixture" } });
    }
    unexpected.push(url);
    return route.abort();
  });
}
