"use client";

import { useCallback, useEffect, useEffectEvent, useState } from "react";

import type { NationalMap, Place, PlaceSnapshot } from "@/lib/data/model";
import { buildPlaceSnapshot, loadStaticNationalMap, loadStaticSnapshot } from "@/lib/data/snapshot";
import { DataError } from "@/lib/data/soda";
import { stateByCode } from "@/lib/data/states";
import { fetchLatestWeek, fetchNationalMap, fetchStateCounties } from "@/lib/data/wastewater";

export type LoadState<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; data: T; source: "live" | "snapshot" };

/**
 * In-memory cache for this tab only (never persisted: CDC data are public, but "store nothing"
 * keeps the privacy story simple). Entries live for ten minutes.
 */
const TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { at: number; promise: Promise<unknown> }>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.promise as Promise<T>;
  const promise = load();
  cache.set(key, { at: Date.now(), promise });
  promise.catch(() => cache.delete(key));
  return promise;
}

export function errorMessage(error: unknown): string {
  if (error instanceof DataError) {
    switch (error.kind) {
      case "timeout":
        return "data.cdc.gov took too long to respond. CDC's open-data service is sometimes slow; please try again in a minute.";
      case "network":
        return "We couldn't reach data.cdc.gov. Check your connection, or a browser extension may be blocking the request.";
      case "http":
        return `data.cdc.gov returned an error (HTTP ${error.status ?? "?"}). Please try again later.`;
      case "invalid":
        return "CDC's data format looks different from what OutbreakLens expects. Please report this on GitHub.";
      case "aborted":
        return "The request was cancelled.";
    }
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

function useLoader<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<{ data: T; source: "live" | "snapshot" }>,
) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ token: string; state: LoadState<T> } | null>(null);
  const token = `${key}#${attempt}`;
  const run = useEffectEvent(load);

  useEffect(() => {
    const controller = new AbortController();
    run(controller.signal)
      .then((value) => setResult({ token, state: { status: "ready", ...value } }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({ token, state: { status: "error", message: errorMessage(error) } });
        }
      });
    return () => controller.abort();
  }, [token]);

  const retry = useCallback(() => {
    cache.delete(key);
    setAttempt((n) => n + 1);
  }, [key]);
  // A result for an older key/attempt means the new one is still loading.
  const state: LoadState<T> = result?.token === token ? result.state : { status: "loading" };
  return { state, retry };
}

/**
 * Live CDC data first; if CDC is unreachable, fall back to the weekly static snapshot when one
 * exists for this place. A pre-generated AI summary is attached when it is for the same week.
 */
export function usePlaceSnapshot(place: Place | null) {
  const key = place ? `place:${place.id}` : "place:none";
  return useLoader<PlaceSnapshot>(key, async () => {
    if (!place) throw new Error("Unknown place.");
    const staticSnapshot = loadStaticSnapshot(place.id);
    try {
      const live = await cached(key, () => buildPlaceSnapshot(place));
      const saved = await staticSnapshot;
      const ai =
        saved?.summary.ai && saved.wastewater.weekEnd === live.wastewater.weekEnd
          ? saved.summary.ai
          : null;
      return { data: { ...live, summary: { ...live.summary, ai } }, source: "live" };
    } catch (error) {
      const saved = await staticSnapshot;
      if (saved) return { data: saved, source: "snapshot" };
      throw error;
    }
  });
}

export function useNationalMap() {
  return useLoader<NationalMap>("national-map", async () => {
    try {
      return { data: await cached("national-map", () => fetchNationalMap()), source: "live" };
    } catch (error) {
      const saved = await loadStaticNationalMap();
      if (saved) return { data: saved, source: "snapshot" };
      throw error;
    }
  });
}

/** Counties with recent wastewater sites in a state (for the county picker). */
export function useStateCounties(stateCode: string | null) {
  const key = `counties:${stateCode ?? ""}`;
  return useLoader<string[]>(key, async () => {
    const state = stateCode ? stateByCode(stateCode) : undefined;
    if (!state) return { data: [], source: "live" };
    const counties = await cached(key, async () => {
      const { weekEnd } = await cached("latest-week", () => fetchLatestWeek());
      return weekEnd ? fetchStateCounties(state.name, weekEnd) : [];
    });
    return { data: counties, source: "live" };
  });
}

export interface ManyResult {
  place: Place;
  snapshot: PlaceSnapshot | null;
  source: "live" | "snapshot" | null;
  error: string | null;
}

/** Loads several places at once (compare tool). One failing place never blanks the others. */
export function useManySnapshots(places: readonly Place[]) {
  const key = `many:${places.map((p) => p.id).join("|")}`;
  return useLoader<ManyResult[]>(key, async () => {
    const results = await Promise.all(
      places.map(async (place): Promise<ManyResult> => {
        try {
          const snapshot = await cached(`place:${place.id}`, () => buildPlaceSnapshot(place));
          return { place, snapshot, source: "live", error: null };
        } catch (error) {
          const saved = await loadStaticSnapshot(place.id);
          return saved
            ? { place, snapshot: saved, source: "snapshot", error: null }
            : { place, snapshot: null, source: null, error: errorMessage(error) };
        }
      }),
    );
    return { data: results, source: "live" };
  });
}
