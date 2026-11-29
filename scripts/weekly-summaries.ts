/**
 * Weekly snapshot generator, run by .github/workflows/weekly-summaries.yml (and locally with
 * `npm run snapshots`).
 *
 * 1. Fetches the national map and every place in config/places.json from CDC open data.
 * 2. Writes static JSON to public/data/ so embeds and visitors need no live CDC call or key.
 * 3. If ANTHROPIC_API_KEY (preferred) or OPENAI_API_KEY is set, adds an AI-written summary that
 *    passes the wording checks. Otherwise the deterministic summary is used.
 *
 * Only aggregate public data is ever sent to the AI provider.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { z } from "zod";

import { collectText, createProvider } from "@/lib/ai";
import type { ProviderId } from "@/lib/ai/types";
import { parsePlaceId, placeSlug, type AiSummary, type PlaceSnapshot } from "@/lib/data/model";
import { buildPlaceSnapshot, type SnapshotIndex } from "@/lib/data/snapshot";
import { fetchNationalMap } from "@/lib/data/wastewater";
import { SYSTEM_PROMPT, checkAiText, userPrompt } from "@/lib/summary/prompt";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "data");

const ConfigSchema = z.object({ places: z.array(z.string()).min(1).max(50) });

function log(message: string): void {
  process.stdout.write(`[weekly-summaries] ${message}\n`);
}

function aiConfig(): { id: ProviderId; apiKey: string; model: string } | null {
  const anthropic = process.env.ANTHROPIC_API_KEY?.trim();
  if (anthropic) {
    return {
      id: "anthropic",
      apiKey: anthropic,
      model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
    };
  }
  const openai = process.env.OPENAI_API_KEY?.trim();
  if (openai) return { id: "openai", apiKey: openai, model: process.env.OPENAI_MODEL || "gpt-5.5" };
  return null;
}

async function aiSummary(snapshot: PlaceSnapshot): Promise<AiSummary | null> {
  const config = aiConfig();
  if (!config) return null;
  try {
    const provider = createProvider(config);
    const text = await collectText(
      provider.streamText({
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", text: userPrompt(snapshot) }],
      }),
    );
    const check = checkAiText(text);
    if (!check.ok) {
      console.warn(`[weekly-summaries] AI text rejected for ${snapshot.place.id}: ${check.reason}`);
      return null;
    }
    return {
      text,
      provider: config.id,
      model: config.model,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    // The deterministic summary is always there, so an AI failure must never fail the job.
    console.warn(
      `[weekly-summaries] AI summary failed for ${snapshot.place.id}: ${error instanceof Error ? error.message : String(error)}`,
    );
    return null;
  }
}

function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

async function main(): Promise<void> {
  const config = ConfigSchema.parse(
    JSON.parse(readFileSync(join(root, "config", "places.json"), "utf8")),
  );
  log(`AI summaries: ${aiConfig() ? `on (${aiConfig()?.id})` : "off (no API key secret set)"}`);

  const map = await fetchNationalMap();
  writeJson(join(outDir, "national-map.json"), map);
  log(`national map: week ending ${map.weekEnd}, ${Object.keys(map.states).length} states`);

  const index: SnapshotIndex = {
    version: 1,
    generatedAt: new Date().toISOString(),
    weekEnd: map.weekEnd,
    places: [],
  };
  let failures = 0;
  for (const id of config.places) {
    const place = parsePlaceId(id);
    if (!place) {
      console.warn(`[weekly-summaries] skipping unknown place id "${id}"`);
      failures++;
      continue;
    }
    try {
      const base = await buildPlaceSnapshot(place);
      const ai = await aiSummary(base);
      const snapshot: PlaceSnapshot = { ...base, summary: { ...base.summary, ai } };
      const file = `places/${placeSlug(place.id)}.json`;
      writeJson(join(outDir, file), snapshot);
      index.places.push({ id: place.id, name: place.name, file, ai: ai != null });
      log(`${place.id}: ok${ai ? " (with AI summary)" : ""}`);
    } catch (error) {
      failures++;
      console.error(`[weekly-summaries] ${id} failed:`, error);
    }
  }
  writeJson(join(outDir, "index.json"), index);
  if (failures === config.places.length) {
    throw new Error("Every place failed; leaving the job red so someone looks.");
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
