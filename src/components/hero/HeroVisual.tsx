"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

import { usePrefersReducedMotion } from "@/hooks/useReducedMotion";

const HeroScene = dynamic(() => import("./HeroScene"), { ssr: false, loading: () => null });

let webglCache: boolean | null = null;
function hasWebGL(): boolean {
  if (webglCache != null) return webglCache;
  try {
    const canvas = document.createElement("canvas");
    webglCache = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    webglCache = false;
  }
  return webglCache;
}

const noop = () => () => {};

/** Flat SVG stand-in: shown before the 3D scene loads, without WebGL, or with reduced motion. */
export function HeroFallback() {
  const rows = [0, 1, 2, 3, 4, 5];
  return (
    <svg
      aria-hidden
      viewBox="0 0 600 420"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
    >
      {rows.map((r) => (
        <g key={r} style={{ transform: `translateY(${150 + r * 34}px)` }}>
          <path
            d={`M-600 0 ${Array.from({ length: 24 }, (_, i) => `Q ${-575 + i * 50} ${i % 2 ? -14 : 14} ${-550 + i * 50} 0`).join(" ")}`}
            fill="none"
            stroke={r % 3 === 1 ? "rgb(var(--c-sun))" : "rgb(var(--c-electric))"}
            strokeOpacity={0.55 - r * 0.05}
            strokeWidth={2}
            strokeDasharray="2 9"
            strokeLinecap="round"
            className="motion-safe:animate-[wave-drift_18s_linear_infinite]"
            style={{ animationDuration: `${16 + r * 3}s` }}
          />
        </g>
      ))}
      {[
        [140, 150, "--c-sun"],
        [300, 210, "--c-pop"],
        [440, 170, "--c-primary"],
        [520, 250, "--c-sun"],
      ].map(([cx, cy, c]) => (
        <g key={`${cx}`}>
          <circle
            cx={cx}
            cy={cy}
            r={16}
            fill="none"
            stroke={`rgb(var(${c}))`}
            strokeOpacity={0.5}
            strokeWidth={2}
          />
          <circle cx={cx} cy={cy} r={7} fill={`rgb(var(${c}))`} />
        </g>
      ))}
    </svg>
  );
}

/** 3D hero when the device can afford it; flat fallback otherwise. */
export function HeroVisual() {
  const reduce = usePrefersReducedMotion();
  const webgl = useSyncExternalStore(noop, hasWebGL, () => false);
  return (
    <div className="absolute inset-0">{webgl && !reduce ? <HeroScene /> : <HeroFallback />}</div>
  );
}
