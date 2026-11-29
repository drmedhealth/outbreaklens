"use client";

import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  PlugZap,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useEffect, useId, useState } from "react";

import {
  createProvider,
  PROVIDER_META,
  toErrorInfo,
  type ErrorInfo,
  type ProviderId,
} from "@/lib/ai";
import {
  DEFAULT_AI_SETTINGS,
  modelFor,
  readAiSettings,
  writeAiSettings,
  type AiSettings,
} from "@/lib/ai/settings";
import { PROVIDER_IDS } from "@/lib/ai/types";
import {
  clearAllApiKeys,
  isSecureStorageAvailable,
  listStoredProviders,
  loadApiKey,
  removeApiKey,
  saveApiKey,
} from "@/lib/crypto/keyStore";
import { cn } from "@/lib/utils/format";

type Status =
  | { kind: "idle" }
  | { kind: "busy"; what: string }
  | { kind: "ok"; message: string }
  | { kind: "error"; error: ErrorInfo };

const CUSTOM = "__custom__";

export function SettingsPanel() {
  const uid = useId();
  const [settings, setSettings] = useState<AiSettings>(DEFAULT_AI_SETTINGS);
  const [stored, setStored] = useState<ProviderId[]>([]);
  const [keyInput, setKeyInput] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [customModel, setCustomModel] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [secure, setSecure] = useState(true);

  // Browser storage is only readable after mount (static export renders without it).
  useEffect(() => {
    queueMicrotask(() => {
      setSettings(readAiSettings());
      setStored(listStoredProviders());
      setSecure(isSecureStorageAvailable());
    });
  }, []);

  const provider = settings.provider;
  const meta = PROVIDER_META[provider];
  const model = modelFor(settings);
  const isCustom = !meta.modelOptions.some((o) => o.id === model);
  const hasKey = stored.includes(provider);

  const update = (next: AiSettings) => {
    setSettings(next);
    writeAiSettings(next);
  };

  const onSave = async () => {
    if (!keyInput.trim()) return;
    setStatus({ kind: "busy", what: "Encrypting and saving…" });
    try {
      await saveApiKey(provider, keyInput);
      setKeyInput("");
      setStored(listStoredProviders());
      setStatus({ kind: "ok", message: `${meta.label} key saved, encrypted on this device.` });
    } catch (error) {
      setStatus({ kind: "error", error: toErrorInfo(error) });
    }
  };

  const onTest = async () => {
    setStatus({ kind: "busy", what: `Contacting ${meta.label}…` });
    try {
      const key = keyInput.trim() || (await loadApiKey(provider));
      if (!key) throw new Error(`Add a ${meta.label} key first.`);
      await createProvider({ id: provider, apiKey: key, model }).testConnection();
      setStatus({ kind: "ok", message: `Connected to ${meta.label} with model ${model}.` });
    } catch (error) {
      setStatus({ kind: "error", error: toErrorInfo(error) });
    }
  };

  const onRemove = async () => {
    await removeApiKey(provider);
    setStored(listStoredProviders());
    setStatus({ kind: "ok", message: `${meta.label} key removed from this browser.` });
  };

  const onClearAll = async () => {
    await clearAllApiKeys();
    setStored([]);
    setStatus({ kind: "ok", message: "All keys and the device encryption key were deleted." });
  };

  return (
    <div className="container-page grid grid-cols-1 items-start gap-6 py-10 lg:grid-cols-[1.4fr_1fr]">
      <section className="card p-5 sm:p-7" aria-labelledby="ai-title">
        <h2 id="ai-title" className="flex items-center gap-3 text-2xl">
          <span className="grid size-10 grid-cols-1 place-items-center rounded-2xl bg-pop-soft text-ink">
            <KeyRound aria-hidden className="size-5" />
          </span>
          Bring your own AI key
        </h2>
        <p className="mt-2 text-muted">
          Optional. Powers &ldquo;Explain this week&rdquo;. Everything else works without a key.
        </p>
        {!secure && (
          <p role="alert" className="mt-4 rounded-2xl bg-warn-soft px-4 py-3 text-sm">
            This browser blocks Web Crypto or IndexedDB (private mode?), so keys cannot be stored
            safely here.
          </p>
        )}

        <fieldset className="mt-6">
          <legend className="label">Provider</legend>
          <div
            role="radiogroup"
            aria-label="Provider"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
          >
            {PROVIDER_IDS.map((id) => {
              const m = PROVIDER_META[id];
              const active = id === provider;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    update({ ...settings, provider: id });
                    setStatus({ kind: "idle" });
                    setKeyInput("");
                  }}
                  className={cn(
                    "rounded-2xl border-2 p-4 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5",
                    active ? "border-ink shadow-sticker dark:border-sun" : "border-line/40",
                  )}
                >
                  <span className="flex items-center justify-between gap-2 font-display font-bold">
                    {m.label}
                    {stored.includes(id) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2 py-0.5 text-[11px] text-ok">
                        <CheckCircle2 aria-hidden className="size-3" /> Key saved
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-xs text-muted">{m.note}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-model`} className="label">
              Model
            </label>
            <select
              id={`${uid}-model`}
              className="input"
              value={isCustom ? CUSTOM : model}
              onChange={(e) => {
                if (e.target.value === CUSTOM) {
                  setCustomModel(model);
                  return;
                }
                update({ ...settings, models: { ...settings.models, [provider]: e.target.value } });
              }}
            >
              {meta.modelOptions.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id} ({o.note})
                </option>
              ))}
              <option value={CUSTOM}>Custom model…</option>
            </select>
          </div>
          {(isCustom || customModel) && (
            <div>
              <label htmlFor={`${uid}-custom`} className="label">
                Custom model id
              </label>
              <input
                id={`${uid}-custom`}
                className="input font-mono text-sm"
                value={isCustom ? model : customModel}
                onChange={(e) => setCustomModel(e.target.value)}
                onBlur={(e) => {
                  const value = e.target.value.trim();
                  if (value)
                    update({ ...settings, models: { ...settings.models, [provider]: value } });
                }}
              />
            </div>
          )}
        </div>

        <div className="mt-5">
          <label htmlFor={`${uid}-key`} className="label">
            {meta.label} API key{" "}
            {hasKey && (
              <span className="font-normal text-muted">
                (a key is saved; enter a new one to replace it)
              </span>
            )}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                id={`${uid}-key`}
                type={showKey ? "text" : "password"}
                autoComplete="off"
                spellCheck={false}
                className="input !pr-12 font-mono text-sm"
                placeholder={hasKey ? "••••••••••••" : meta.keyPlaceholder}
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-surface-2"
                aria-label={showKey ? "Hide key" : "Show key"}
              >
                {showKey ? (
                  <EyeOff aria-hidden className="size-4" />
                ) : (
                  <Eye aria-hidden className="size-4" />
                )}
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-xs text-muted">
            Get a key at{" "}
            <a href={meta.keyUrl} target="_blank" rel="noreferrer" className="link">
              {new URL(meta.keyUrl).host}
            </a>
            . Prefer a key with a spend limit.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-primary"
            disabled={!keyInput.trim() || !secure}
            onClick={() => void onSave()}
          >
            <ShieldCheck aria-hidden className="size-4" /> Save key
          </button>
          <button
            type="button"
            className="btn btn-outline"
            disabled={!keyInput.trim() && !hasKey}
            onClick={() => void onTest()}
          >
            <PlugZap aria-hidden className="size-4" /> Test connection
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={!hasKey}
            onClick={() => void onRemove()}
          >
            <Trash2 aria-hidden className="size-4" /> Remove key
          </button>
        </div>

        <div aria-live="polite" className="mt-4 min-h-6">
          {status.kind === "busy" && (
            <p className="inline-flex items-center gap-2 text-sm text-muted">
              <Loader2 aria-hidden className="size-4 animate-spin" /> {status.what}
            </p>
          )}
          {status.kind === "ok" && (
            <p className="inline-flex items-center gap-2 rounded-2xl bg-ok-soft px-4 py-2.5 text-sm font-semibold text-ink">
              <CheckCircle2 aria-hidden className="size-4 text-ok" /> {status.message}
            </p>
          )}
          {status.kind === "error" && (
            <div role="alert" className="rounded-2xl bg-danger-soft px-4 py-3 text-sm text-ink">
              <p className="font-semibold">{status.error.message}</p>
              {status.error.hint && <p className="mt-1 text-muted">{status.error.hint}</p>}
            </div>
          )}
        </div>

        {stored.length > 0 && (
          <button type="button" className="link mt-4 text-sm" onClick={() => void onClearAll()}>
            Delete all keys and the device encryption key
          </button>
        )}
      </section>

      <aside className="card-sticker p-5 sm:p-6" aria-labelledby="how-keys">
        <h2 id="how-keys" className="text-xl">
          How your key is protected
        </h2>
        <ol className="mt-4 space-y-3 text-sm leading-relaxed text-ink">
          {[
            "Your browser creates a random AES-GCM 256-bit key with Web Crypto. It is non-extractable: page code can use it but never read it.",
            "Your API key is encrypted with that device key and a fresh IV. Only ciphertext is stored, in this browser.",
            "When you ask for an explanation, the key is decrypted in memory and sent straight to the provider you picked. OutbreakLens has no server.",
            "Only aggregate public CDC numbers for the place are sent. There is no personal data to send.",
          ].map((t, i) => (
            <li key={t} className="flex gap-3">
              <span className="grid size-6 shrink-0 grid-cols-1 place-items-center rounded-full bg-sun font-mono text-xs font-bold text-sun-ink">
                {i + 1}
              </span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-muted">
          The site&apos;s Content Security Policy only allows network requests to data.cdc.gov and
          the four provider APIs. Malicious code running on this origin could still use the device
          key, so treat encryption as defence in depth and use keys with spend limits.
        </p>
      </aside>
    </div>
  );
}
