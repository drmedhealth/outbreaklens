"use client";

import { KeyRound, Loader2, Sparkles, Square } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { createProvider, isAbortError, PROVIDER_META, toErrorInfo, type ErrorInfo } from "@/lib/ai";
import { modelFor, readAiSettings } from "@/lib/ai/settings";
import { isSecureStorageAvailable, loadApiKey } from "@/lib/crypto/keyStore";
import type { Pathogen } from "@/lib/data/levels";
import type { PlaceSnapshot } from "@/lib/data/model";
import { SYSTEM_PROMPT, checkAiText, userPrompt } from "@/lib/summary/prompt";

type Phase =
  | { kind: "idle" }
  | { kind: "streaming"; text: string }
  | { kind: "done"; text: string; label: string }
  | { kind: "rejected"; reason: string }
  | { kind: "error"; error: ErrorInfo };

/**
 * "Explain this week": BYOK AI summary of the aggregate numbers on screen. The request goes
 * straight from this browser to the viewer's chosen provider with the viewer's own key.
 */
export function ExplainThisWeek({
  snapshot,
  pathogens,
}: {
  snapshot: PlaceSnapshot;
  pathogens?: readonly Pathogen[];
}) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [needsKey, setNeedsKey] = useState(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const run = async () => {
    const settings = readAiSettings();
    const key = isSecureStorageAvailable() ? await loadApiKey(settings.provider) : null;
    if (!key) {
      setNeedsKey(true);
      return;
    }
    setNeedsKey(false);
    const model = modelFor(settings);
    const provider = createProvider({ id: settings.provider, apiKey: key, model });
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    let text = "";
    setPhase({ kind: "streaming", text });
    try {
      for await (const delta of provider.streamText({
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", text: userPrompt(snapshot, pathogens) }],
        signal: abort.signal,
      })) {
        text += delta;
        setPhase({ kind: "streaming", text });
      }
      const check = checkAiText(text);
      if (!check.ok) setPhase({ kind: "rejected", reason: check.reason });
      else
        setPhase({
          kind: "done",
          text: text.trim(),
          label: `${PROVIDER_META[settings.provider].label} · ${model}`,
        });
    } catch (error) {
      if (isAbortError(error)) setPhase({ kind: "idle" });
      else setPhase({ kind: "error", error: toErrorInfo(error) });
    }
  };

  const streaming = phase.kind === "streaming";
  return (
    <div className="mt-5 border-t border-line/25 pt-5">
      <div className="flex flex-wrap items-center gap-3">
        {streaming ? (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => controller.current?.abort()}
          >
            <Square aria-hidden className="size-3.5 fill-current" /> Stop
          </button>
        ) : (
          <button type="button" className="btn btn-pop btn-sm" onClick={() => void run()}>
            <Sparkles aria-hidden className="size-4" /> Explain this week with AI
          </button>
        )}
        <p className="text-xs text-muted">
          Uses your own key, browser to provider. Only these public aggregate numbers are sent.
        </p>
      </div>

      {needsKey && (
        <p className="mt-3 flex items-center gap-2 rounded-2xl bg-sun-soft px-4 py-3 text-sm text-ink">
          <KeyRound aria-hidden className="size-4 shrink-0" />
          <span>
            Add an API key in{" "}
            <Link href="/settings" className="link">
              Settings
            </Link>{" "}
            to use AI explanations. The deterministic summary above always works without one.
          </span>
        </p>
      )}

      <div aria-live="polite" aria-busy={streaming}>
        {(phase.kind === "streaming" || phase.kind === "done") && (
          <div className="mt-4 rounded-3xl bg-pop-soft/70 p-5 dark:bg-pop-soft">
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-ink uppercase">
              {streaming ? (
                <Loader2 aria-hidden className="size-3.5 animate-spin" />
              ) : (
                <Sparkles aria-hidden className="size-3.5" />
              )}
              {streaming
                ? "Writing…"
                : `AI explanation · ${phase.kind === "done" ? phase.label : ""}`}
            </p>
            <div className="space-y-3 leading-relaxed whitespace-pre-line text-ink">
              {phase.text}
            </div>
          </div>
        )}
        {phase.kind === "rejected" && (
          <p role="alert" className="mt-4 rounded-2xl bg-warn-soft px-4 py-3 text-sm text-ink">
            The AI answer was hidden because it did not follow OutbreakLens wording rules (
            {phase.reason}). Please rely on the summary above.
          </p>
        )}
        {phase.kind === "error" && (
          <div role="alert" className="mt-4 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-ink">
            <p className="font-semibold">{phase.error.message}</p>
            {phase.error.hint && <p className="mt-1 text-muted">{phase.error.hint}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
