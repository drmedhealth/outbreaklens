"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { MAP_VIEWBOX, STATE_SHAPES } from "@/data/us-states";
import { LEVEL_LABEL, PATHOGEN_INFO, levelRank, type Pathogen } from "@/lib/data/levels";
import type { NationalMap } from "@/lib/data/model";
import { stateByFips } from "@/lib/data/states";
import { cn, formatValue } from "@/lib/utils/format";

const TREND_TEXT = {
  up: "rising",
  down: "falling",
  steady: "about the same",
  unknown: "no comparison",
};

/**
 * Choropleth of state wastewater viral activity. Each state is a real link (keyboard and screen
 * reader friendly) and fades in with a west-to-east sweep. A list view sits beside it for
 * anyone who prefers text.
 */
export function USMap({
  map,
  pathogen,
  className,
  interactive = true,
}: {
  map: NationalMap | null;
  pathogen: Pathogen;
  className?: string;
  interactive?: boolean;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<{ fips: string; x: number; y: number } | null>(null);

  const hovered = hover ? stateByFips(hover.fips) : undefined;
  const hoveredEntry = hovered ? map?.states[hovered.code]?.[pathogen] : undefined;

  return (
    <div className={cn("relative", className)}>
      <svg
        viewBox={MAP_VIEWBOX}
        className="h-auto w-full"
        role={interactive ? "group" : "img"}
        aria-label={`Map of US states coloured by ${PATHOGEN_INFO[pathogen].label} wastewater viral activity level`}
        onPointerLeave={() => setHover(null)}
      >
        {STATE_SHAPES.map((shape) => {
          const state = stateByFips(shape.fips);
          if (!state) return null;
          const entry = map?.states[state.code]?.[pathogen];
          const level = entry?.level ?? "no-data";
          const label = `${state.name}: ${entry ? `${LEVEL_LABEL[level]}, ${TREND_TEXT[entry.trend]}` : "no data"}`;
          const path = (
            <motion.path
              d={shape.d}
              fill={`rgb(var(--c-lvl-${levelRank(level)}))`}
              stroke="rgb(var(--c-surface))"
              strokeWidth={1.2}
              strokeLinejoin="round"
              initial={reduce ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: map ? 1 : 0.35, scale: 1 }}
              transition={{
                duration: 0.6,
                delay: reduce ? 0 : (shape.cx / 975) * 0.7,
                ease: [0.16, 1, 0.3, 1],
              }}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
              className={cn(
                "transition-[filter] duration-200",
                hover?.fips === shape.fips &&
                  "[stroke:rgb(var(--c-ink))] [stroke-width:2] brightness-110",
              )}
            />
          );
          if (!interactive) return <g key={shape.fips}>{path}</g>;
          const href = `/state/${state.code.toLowerCase()}`;
          return (
            <a
              key={shape.fips}
              href={href}
              aria-label={label}
              className="cursor-pointer outline-none focus-visible:[&>path]:[stroke:rgb(var(--c-electric))] focus-visible:[&>path]:[stroke-width:3]"
              onClick={(e) => {
                e.preventDefault();
                router.push(href);
              }}
              onPointerMove={(e) => {
                // React types SVG <a> as an HTML anchor; walk up to the <svg> for coordinates.
                const svg = e.currentTarget.closest("svg")?.getBoundingClientRect();
                if (!svg) return;
                setHover({ fips: shape.fips, x: e.clientX - svg.left, y: e.clientY - svg.top });
              }}
              onFocus={() => setHover({ fips: shape.fips, x: -1, y: -1 })}
              onBlur={() => setHover(null)}
            >
              <title>{label}</title>
              {path}
            </a>
          );
        })}
      </svg>

      {hover && hovered && hover.x >= 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute z-10 w-52 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-2xl border border-line/30 bg-surface p-3 text-sm shadow-lift"
          style={{ left: hover.x, top: hover.y }}
        >
          <p className="font-display font-bold text-ink">{hovered.name}</p>
          {hoveredEntry ? (
            <>
              <p className="mt-1 flex items-center gap-2">
                <span
                  className={cn(
                    `lvl-${levelRank(hoveredEntry.level)}`,
                    "rounded-full px-2 py-0.5 text-xs font-bold",
                  )}
                >
                  {LEVEL_LABEL[hoveredEntry.level]}
                </span>
                <span className="text-xs text-muted">{TREND_TEXT[hoveredEntry.trend]}</span>
              </p>
              <p className="mt-1 font-mono text-xs text-muted">
                WVAL {formatValue(hoveredEntry.value, 2)} · {hoveredEntry.sites} sites
              </p>
            </>
          ) : (
            <p className="mt-1 text-xs text-muted">No reporting sites this week</p>
          )}
        </div>
      )}
    </div>
  );
}
