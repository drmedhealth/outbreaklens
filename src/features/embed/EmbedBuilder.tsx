"use client";

import { Check, Copy, Monitor, Moon, Sparkles, Sun } from "lucide-react";
import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { PlaceSearch } from "@/components/ui/PlaceSearch";
import { useIsClient } from "@/hooks/useIsClient";
import { CountyAdder } from "@/features/compare/Compare";
import { SITE_URL } from "@/lib/config/site";
import { PATHOGEN_INFO, PATHOGENS, type Pathogen } from "@/lib/data/levels";
import { NATION, parsePlaceId, type Place } from "@/lib/data/model";
import { SnapshotIndexSchema, type SnapshotIndex } from "@/lib/data/snapshot";
import { snippetFor, type EmbedFormat, type EmbedTheme } from "@/lib/embed/snippet";
import { cn } from "@/lib/utils/format";

type Theme = EmbedTheme;
type Format = EmbedFormat;

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-sun btn-sm"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        });
      }}
    >
      {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
      {copied ? "Copied" : "Copy snippet"}
      <span className="sr-only" aria-live="polite">
        {copied ? "Snippet copied to clipboard" : ""}
      </span>
    </button>
  );
}

export function EmbedBuilder() {
  const params = useSearchParams();
  const [place, setPlace] = useState<Place>(
    () => parsePlaceId(params.get("place")) ?? parsePlaceId("CA:Los Angeles") ?? NATION,
  );
  const [pathogens, setPathogens] = useState<Pathogen[]>([...PATHOGENS]);
  const [theme, setTheme] = useState<Theme>("auto");
  const [format, setFormat] = useState<Format>("component");
  const [backdrop, setBackdrop] = useState<"light" | "navy">("light");
  const [index, setIndex] = useState<SnapshotIndex | null>(null);
  // The preview reads snapshots from this site; the snippet always points at SITE_URL.
  const isClient = useIsClient();
  const origin = isClient ? window.location.origin : "";

  useEffect(() => {
    fetch("/data/index.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: unknown) => {
        const parsed = SnapshotIndexSchema.safeParse(json);
        if (parsed.success) setIndex(parsed.data);
      })
      .catch(() => setIndex(null));
  }, []);

  const snippet = useMemo(
    () => snippetFor({ siteUrl: SITE_URL, place: place.id, pathogens, theme, format, height: 520 }),
    [place.id, pathogens, theme, format],
  );
  const pre = index?.places.find((p) => p.id === place.id);

  const toggle = (p: Pathogen) =>
    setPathogens((list) => {
      if (list.includes(p)) return list.length > 1 ? list.filter((x) => x !== p) : list;
      return PATHOGENS.filter((x) => x === p || list.includes(x));
    });

  return (
    <div className="container-page grid grid-cols-1 items-start gap-6 py-10 lg:grid-cols-[1fr_1.1fr]">
      <Script src="/embed/outbreaklens.js" strategy="afterInteractive" />
      <section className="card p-5 sm:p-7" aria-labelledby="configure">
        <h2 id="configure" className="text-2xl">
          1. Configure
        </h2>

        <fieldset className="mt-5">
          <legend className="label">Place</legend>
          <p className="mb-3 inline-flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-navy px-3 py-1 font-semibold text-on-navy">
              {place.name}
            </span>
            {pre ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-xs font-bold text-ok">
                <Sparkles aria-hidden className="size-3.5" /> Pre-generated weekly
                {pre.ai ? " with AI summary" : ""}
              </span>
            ) : (
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">
                Loads live from CDC
              </span>
            )}
          </p>
          <PlaceSearch
            placeholder="Change to a state or the US"
            onPick={(id) => {
              const next = parsePlaceId(id);
              if (next) setPlace(next);
            }}
          />
          <div className="mt-3">
            <CountyAdder
              disabled={false}
              onAdd={(id) => {
                const next = parsePlaceId(id);
                if (next) setPlace(next);
              }}
            />
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="label">Viruses</legend>
          <div className="flex flex-wrap gap-2">
            {PATHOGENS.map((p) => (
              <button
                key={p}
                type="button"
                role="checkbox"
                aria-checked={pathogens.includes(p)}
                className="chip"
                onClick={() => toggle(p)}
              >
                {pathogens.includes(p) && <Check aria-hidden className="size-3.5" />}
                {PATHOGEN_INFO[p].label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="label">Theme</legend>
          <div role="radiogroup" aria-label="Theme" className="flex flex-wrap gap-2">
            {(
              [
                ["light", "Light", Sun],
                ["dark", "Dark", Moon],
                ["auto", "Match visitor", Monitor],
              ] as const
            ).map(([value, label, Icon]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={theme === value}
                className="chip"
                onClick={() => setTheme(value)}
              >
                <Icon aria-hidden className="size-3.5" /> {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="label">Format</legend>
          <div role="radiogroup" aria-label="Format" className="flex flex-wrap gap-2">
            {(
              [
                ["component", "Web component (recommended)"],
                ["iframe", "iframe"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={format === value}
                className="chip"
                onClick={() => setFormat(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <h2 className="mt-8 text-2xl">2. Copy</h2>
        <div className="mt-3 overflow-hidden rounded-3xl border-2 border-navy-deep bg-navy-deep">
          <div className="flex items-center justify-between gap-2 px-4 py-2.5">
            <span className="font-mono text-xs text-on-navy/70">
              {format === "iframe" ? "iframe.html" : "embed.html"}
            </span>
            <CopyButton text={snippet} />
          </div>
          <pre className="relative overflow-x-auto px-4 pb-4 font-mono text-[12.5px] leading-relaxed text-on-navy/90">
            <code>{snippet}</code>
          </pre>
        </div>
        <p className="mt-3 text-sm text-muted">
          No cookies, no tracking, no events sent to your page. The script is static and
          CORS-enabled; host it yourself if your policy requires.
        </p>
      </section>

      <section aria-labelledby="preview" className="lg:sticky lg:top-24">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="preview" className="text-2xl">
            Live preview
          </h2>
          <div
            role="radiogroup"
            aria-label="Preview background"
            className="flex rounded-full bg-surface-2 p-1"
          >
            {(["light", "navy"] as const).map((b) => (
              <button
                key={b}
                type="button"
                role="radio"
                aria-checked={backdrop === b}
                onClick={() => setBackdrop(b)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-semibold text-muted",
                  backdrop === b && "bg-surface text-ink shadow-soft",
                )}
              >
                {b === "light" ? "Light page" : "Dark page"}
              </button>
            ))}
          </div>
        </div>
        <div
          className={cn(
            "relative overflow-hidden rounded-4xl border border-line/30 p-5 sm:p-8",
            backdrop === "light" ? "bg-[#ffffff]" : "bg-[#0b1437]",
          )}
        >
          <div aria-hidden className="dot-layer absolute inset-0 text-line/30" />
          <div className="relative">
            {format === "iframe" && origin ? (
              <iframe
                key={snippet}
                src={`/widget/?${new URLSearchParams({ place: place.id, pathogens: pathogens.join(","), theme }).toString()}`}
                title={`Preview: wastewater trends for ${place.name}`}
                className="h-[560px] w-full max-w-[560px] border-0"
              />
            ) : origin ? (
              <outbreak-lens
                key={`${place.id}|${pathogens.join(",")}|${theme}`}
                place={place.id}
                pathogens={pathogens.join(",")}
                theme={theme}
                data-origin={origin}
              />
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
