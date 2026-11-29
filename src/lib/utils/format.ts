const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parts(isoDay: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDay);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

/**
 * "2026-11-14" -> "Nov 14, 2026". Formatted by hand (not Intl with a time zone) so server
 * pre-render and browser hydration always agree, whatever the viewer's zone.
 */
export function formatWeek(isoDay: string | null | undefined): string {
  if (!isoDay) return "unknown date";
  const p = parts(isoDay);
  if (!p) return isoDay;
  return `${MONTHS[p.m - 1] ?? ""} ${p.d}, ${p.y}`;
}

/** "2026-11-14" -> "Nov 14". */
export function formatShortWeek(isoDay: string): string {
  const p = parts(isoDay);
  if (!p) return isoDay;
  return `${MONTHS[p.m - 1] ?? ""} ${p.d}`;
}

export function formatValue(value: number | null | undefined, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return "–";
  return value.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

export function formatPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "–";
  const rounded = Math.round(value);
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}

export function formatPopulation(value: number | null | undefined): string {
  if (value == null) return "unknown";
  if (value >= 1_000_000) return `${formatValue(value / 1_000_000, 1)}M`;
  if (value >= 1_000) return `${formatValue(value / 1_000, 0)}k`;
  return String(value);
}

/** Whole days between two ISO days (b - a). */
export function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b.slice(0, 10)}T00:00:00Z`) - Date.parse(`${a.slice(0, 10)}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
