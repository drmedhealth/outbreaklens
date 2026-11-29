"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useMemo, useState, type KeyboardEvent } from "react";

import { useElementWidth } from "@/hooks/useElementWidth";
import { LEVELS, LEVEL_LABEL, WVAL_CUTOFFS, classifyWval, type Pathogen } from "@/lib/data/levels";
import { cn, formatShortWeek, formatValue, formatWeek } from "@/lib/utils/format";

export interface ChartSeries {
  id: string;
  label: string;
  /** CSS colour, normally a series token such as `rgb(var(--c-s1))`. */
  color: string;
  points: readonly { week: string; value: number | null }[];
}

export interface LineChartProps {
  title: string;
  series: readonly ChartSeries[];
  /** Draws CDC level bands behind the lines (wastewater WVAL charts only). */
  bandsFor?: Pathogen;
  valueLabel: string;
  height?: number;
  digits?: number;
  className?: string;
}

const PAD = { top: 16, right: 16, bottom: 30, left: 40 };
const EASE = [0.16, 1, 0.3, 1] as const;

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(value));
  const n = value / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * exp;
}

/** Splits a series into continuous runs so missing weeks render as gaps, not fake lines. */
function segments(
  points: readonly { week: string; value: number | null }[],
  x: (i: number) => number,
  y: (v: number) => number,
): string[] {
  const out: string[] = [];
  let current = "";
  points.forEach((p, i) => {
    if (p.value == null) {
      if (current) out.push(current);
      current = "";
      return;
    }
    current += `${current ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`;
  });
  if (current) out.push(current);
  return out;
}

/**
 * Accessible, animated SVG line chart: lines draw in, crosshair tooltip on hover, arrow-key
 * navigation with a live region, and a data table for every series.
 */
export function LineChart({
  title,
  series,
  bandsFor,
  valueLabel,
  height = 240,
  digits = 1,
  className,
}: LineChartProps) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const reduce = useReducedMotion();
  const [active, setActive] = useState<number | null>(null);

  const weeks = useMemo(() => series[0]?.points.map((p) => p.week) ?? [], [series]);
  const values = series.flatMap((s) => s.points.map((p) => p.value)).filter((v) => v != null);
  const hasData = values.length > 0;
  const dataMax = hasData ? Math.max(...values) : 1;
  const bandTop = bandsFor ? (WVAL_CUTOFFS[bandsFor][3] ?? 0) * 1.25 : 0;
  const yMax = niceMax(Math.max(dataMax * 1.12, bandTop, bandsFor ? 0 : 0.1));

  const innerW = Math.max(width - PAD.left - PAD.right, 10);
  const innerH = height - PAD.top - PAD.bottom;
  const x = (i: number) =>
    PAD.left + (weeks.length <= 1 ? innerW / 2 : (i / (weeks.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - (Math.min(v, yMax) / yMax) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * yMax);
  const labelEvery = Math.max(1, Math.ceil(weeks.length / Math.max(2, Math.floor(innerW / 70))));

  const bands = bandsFor
    ? LEVELS.map((level, i) => {
        const cut = WVAL_CUTOFFS[bandsFor];
        const lo = i === 0 ? 0 : (cut[i - 1] ?? 0);
        const hi = i < 4 ? (cut[i] ?? yMax) : yMax;
        return { level, lo: Math.min(lo, yMax), hi: Math.min(hi, yMax), rank: i + 1 };
      }).filter((b) => b.hi > b.lo)
    : [];

  const describe = (i: number) => {
    const week = weeks[i];
    if (!week) return "";
    const parts = series.map((s) => {
      const v = s.points[i]?.value ?? null;
      const level = bandsFor && v != null ? `, ${LEVEL_LABEL[classifyWval(bandsFor, v)]}` : "";
      return `${s.label}: ${v == null ? "no data" : `${formatValue(v, digits)} ${valueLabel}${level}`}`;
    });
    return `Week ending ${formatWeek(week)}. ${parts.join("; ")}.`;
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (weeks.length === 0) return;
    const last = weeks.length - 1;
    const current = active ?? last;
    let next: number | null = null;
    if (e.key === "ArrowRight") next = Math.min(last, current + 1);
    else if (e.key === "ArrowLeft") next = Math.max(0, current - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else if (e.key === "Escape") {
      setActive(null);
      return;
    }
    if (next != null) {
      e.preventDefault();
      setActive(next);
    }
  };

  const latestSummary = series
    .map((s) => {
      const last = [...s.points].reverse().find((p) => p.value != null);
      return last
        ? `${s.label} ${formatValue(last.value, digits)} (${formatShortWeek(last.week)})`
        : `${s.label} no data`;
    })
    .join(", ");

  const activeX = active != null ? x(active) : 0;
  const tooltipLeft = Math.min(Math.max(activeX - 90, 0), Math.max(width - 180, 0));

  return (
    <figure className={cn("relative min-w-0", className)}>
      <figcaption className="sr-only">
        {title}. {weeks.length} weeks from {formatWeek(weeks[0])} to{" "}
        {formatWeek(weeks[weeks.length - 1])}. Latest: {latestSummary}. Use the left and right arrow
        keys to read each week, or open the data table below.
      </figcaption>
      <div
        ref={ref}
        // A slider over the weeks: arrow keys move, screen readers read each week's values.
        role="slider"
        tabIndex={0}
        aria-label={`${title}. Use arrow keys to read each week.`}
        aria-valuemin={0}
        aria-valuemax={Math.max(weeks.length - 1, 0)}
        aria-valuenow={active ?? Math.max(weeks.length - 1, 0)}
        aria-valuetext={describe(active ?? Math.max(weeks.length - 1, 0))}
        onKeyDown={onKey}
        onBlur={() => setActive(null)}
        className="relative w-full min-w-0 rounded-2xl outline-offset-4"
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          aria-hidden
          // Percentage width keeps the chart from forcing its container wider on small screens.
          style={{ width: "100%", height }}
          className="block overflow-visible"
          onPointerMove={(e) => {
            if (weeks.length === 0) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const px = e.clientX - rect.left - PAD.left;
            const i = Math.round((px / innerW) * (weeks.length - 1));
            setActive(Math.max(0, Math.min(weeks.length - 1, i)));
          }}
          onPointerLeave={() => setActive(null)}
        >
          {bands.map((b) => (
            <g key={b.level}>
              <rect
                x={PAD.left}
                width={innerW}
                y={y(b.hi)}
                height={Math.max(0, y(b.lo) - y(b.hi))}
                fill={`rgb(var(--c-lvl-${b.rank}))`}
                opacity={0.22}
              />
              {y(b.lo) - y(b.hi) > 13 && (
                <text
                  x={PAD.left + innerW - 6}
                  y={y(b.hi) + 12}
                  textAnchor="end"
                  className="fill-muted font-mono text-[10px] font-semibold"
                >
                  {LEVEL_LABEL[b.level]}
                </text>
              )}
            </g>
          ))}
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={PAD.left + innerW}
                y1={y(t)}
                y2={y(t)}
                stroke="rgb(var(--c-line))"
                strokeOpacity={t === 0 ? 0.6 : 0.22}
                strokeDasharray={t === 0 ? undefined : "3 4"}
              />
              <text
                x={PAD.left - 8}
                y={y(t) + 4}
                textAnchor="end"
                className="fill-muted font-mono text-[10.5px]"
              >
                {formatValue(t, t < 10 && yMax <= 10 ? 1 : 0)}
              </text>
            </g>
          ))}
          {weeks.map((w, i) =>
            // Regular ticks, plus the latest week; drop a tick that would collide with it.
            (i % labelEvery === 0 && weeks.length - 1 - i >= Math.ceil(labelEvery * 0.75)) ||
            i === weeks.length - 1 ? (
              <text
                key={w}
                x={x(i)}
                y={height - 8}
                textAnchor={i === 0 ? "start" : i === weeks.length - 1 ? "end" : "middle"}
                className="fill-muted font-mono text-[10.5px]"
              >
                {formatShortWeek(w)}
              </text>
            ) : null,
          )}

          {series.map((s, si) =>
            segments(s.points, x, y).map((d, di) => (
              <motion.path
                key={`${s.id}-${di}-${width}`}
                d={d}
                fill="none"
                stroke={s.color}
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1.3, delay: 0.1 + si * 0.15, ease: EASE }}
              />
            )),
          )}

          {series.map((s) => {
            const lastIndex = s.points.map((p) => p.value != null).lastIndexOf(true);
            const last = s.points[lastIndex];
            if (!last || last.value == null) return null;
            return (
              <g key={`${s.id}-end`}>
                {!reduce && (
                  <circle
                    cx={x(lastIndex)}
                    cy={y(last.value)}
                    r={5}
                    fill={s.color}
                    className="origin-center animate-ping-slow [transform-box:fill-box]"
                  />
                )}
                <circle
                  cx={x(lastIndex)}
                  cy={y(last.value)}
                  r={5}
                  fill={s.color}
                  stroke="rgb(var(--c-surface))"
                  strokeWidth={2}
                />
              </g>
            );
          })}

          {active != null && (
            <g>
              <line
                x1={activeX}
                x2={activeX}
                y1={PAD.top}
                y2={PAD.top + innerH}
                stroke="rgb(var(--c-ink))"
                strokeOpacity={0.35}
              />
              {series.map((s) => {
                const v = s.points[active]?.value;
                return v == null ? null : (
                  <circle
                    key={s.id}
                    cx={activeX}
                    cy={y(v)}
                    r={5}
                    fill={s.color}
                    stroke="rgb(var(--c-surface))"
                    strokeWidth={2}
                  />
                );
              })}
            </g>
          )}
        </svg>

        {active != null && weeks[active] && (
          <div
            aria-hidden
            className="pointer-events-none absolute top-1 z-10 w-[180px] rounded-2xl border border-line/30 bg-surface p-3 text-xs shadow-lift"
            style={{ left: tooltipLeft }}
          >
            <p className="font-display font-bold text-ink">
              Week ending {formatWeek(weeks[active])}
            </p>
            <ul className="mt-1.5 space-y-1">
              {series.map((s) => {
                const v = s.points[active]?.value ?? null;
                return (
                  <li key={s.id} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5 text-muted">
                      <span
                        aria-hidden
                        className="size-2 shrink-0 rounded-full"
                        style={{ background: s.color }}
                      />
                      <span className="truncate">{s.label}</span>
                    </span>
                    <span className="font-mono font-semibold text-ink">
                      {v == null ? "no data" : formatValue(v, digits)}
                    </span>
                  </li>
                );
              })}
            </ul>
            {bandsFor && series.length === 1 && series[0]?.points[active]?.value != null && (
              <p className="mt-1.5 font-semibold text-ink">
                {LEVEL_LABEL[classifyWval(bandsFor, series[0].points[active]?.value)]}
              </p>
            )}
          </div>
        )}
      </div>

      {series.length > 1 && (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm" aria-label="Legend">
          {series.map((s) => (
            <li key={s.id} className="inline-flex items-center gap-2 font-semibold text-ink">
              <span
                aria-hidden
                className="h-[3px] w-5 rounded-full"
                style={{ background: s.color }}
              />
              {s.label}
            </li>
          ))}
        </ul>
      )}

      <details className="group mt-3">
        <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-full text-sm font-semibold text-primary hover:underline">
          <span aria-hidden className="transition-transform group-open:rotate-90">
            ›
          </span>
          Data table
        </summary>
        <div className="relative mt-2 max-h-72 overflow-auto rounded-2xl border border-line/25">
          <table className="table-clean">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                <th scope="col">Week ending</th>
                {series.map((s) => (
                  <th key={s.id} scope="col">
                    {s.label} ({valueLabel})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...weeks].reverse().map((w) => {
                const i = weeks.indexOf(w);
                return (
                  <tr key={w}>
                    <th
                      scope="row"
                      className="!bg-transparent !text-[0.8rem] !font-semibold !text-ink !normal-case"
                    >
                      {formatWeek(w)}
                    </th>
                    {series.map((s) => {
                      const v = s.points[i]?.value ?? null;
                      return (
                        <td key={s.id} className="font-mono">
                          {v == null ? "No data" : formatValue(v, digits)}
                          {bandsFor && v != null && (
                            <span className="ml-2 font-sans text-xs text-muted">
                              {LEVEL_LABEL[classifyWval(bandsFor, v)]}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
