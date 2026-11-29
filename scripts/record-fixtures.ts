/**
 * Records the exact CDC responses the Playwright smoke tests need (home, national page and the
 * California state page) into e2e/fixtures/cdc.json, keyed by request URL. The tests replay them
 * with route mocking, so CI never depends on data.cdc.gov being up.
 *
 * Run with `npm run fixtures:record` and commit the result when the queries change.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { hospitalUrl, positivityUrl } from "@/lib/data/respiratory";
import {
  aggregateSeriesUrl,
  fetchLatestWeek,
  latestWeekUrl,
  nationalMapUrl,
  stateCountiesUrl,
} from "@/lib/data/wastewater";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "e2e", "fixtures", "cdc.json");

async function main(): Promise<void> {
  const { weekEnd } = await fetchLatestWeek();
  if (!weekEnd) throw new Error("No latest week from CDC");
  const urls = [
    latestWeekUrl(),
    nationalMapUrl(weekEnd),
    aggregateSeriesUrl(null, weekEnd),
    aggregateSeriesUrl("California", weekEnd),
    stateCountiesUrl("California", weekEnd),
    hospitalUrl("USA"),
    hospitalUrl("CA"),
    positivityUrl(),
  ];
  const fixtures: Record<string, unknown> = {};
  for (const url of urls) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    fixtures[url] = await res.json();
    console.log(`recorded ${url.slice(0, 110)}…`);
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(
    out,
    `${JSON.stringify({ recordedAt: new Date().toISOString(), weekEnd, fixtures })}\n`,
  );
  console.log(`wrote ${Object.keys(fixtures).length} fixtures to ${out}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
