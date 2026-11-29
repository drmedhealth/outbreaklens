import {
  LEVELS,
  LEVEL_LABEL,
  PATHOGEN_INFO,
  levelRank,
  type Pathogen,
  type Trend,
} from "@/lib/data/levels";
import { countyLabel, type PlaceSnapshot } from "@/lib/data/model";
import { buildSummary } from "@/lib/summary/deterministic";
import { formatShortWeek, formatValue, formatWeek } from "@/lib/utils/format";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const TREND: Readonly<Record<Trend, string>> = {
  up: "↗ Rising",
  down: "↘ Falling",
  steady: "→ About the same",
  unknown: "No comparison",
};

function meter(rank: number): string {
  return `<span class="meter" aria-hidden="true">${LEVELS.map(
    (_, i) => `<i class="${i < rank ? "" : "off"}" style="height:${5 + i * 2}px"></i>`,
  ).join("")}</span>`;
}

function spark(values: readonly (number | null)[], color: string): string {
  const nums = values.filter((v): v is number => v != null);
  if (nums.length < 2) return "";
  const w = 84;
  const h = 26;
  const max = Math.max(...nums);
  const min = Math.min(...nums, 0);
  const span = max - min || 1;
  const step = w / Math.max(values.length - 1, 1);
  let d = "";
  values.forEach((v, i) => {
    if (v == null) return;
    d += `${d ? "L" : "M"}${(i * step).toFixed(1)},${(h - 2 - ((v - min) / span) * (h - 4)).toFixed(1)}`;
  });
  return `<svg class="spark" aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

export function placeTitle(snapshot: PlaceSnapshot): string {
  const { place } = snapshot;
  if (place.kind === "county" && place.county) {
    return `${countyLabel(place.county)}, ${place.stateCode ?? ""}`;
  }
  return place.name;
}

export interface RenderOptions {
  pathogens: readonly Pathogen[];
  /** Absolute link back to the full place page on the OutbreakLens site. */
  moreUrl: string;
}

/** Pure HTML for the widget body. Every dynamic string is escaped. */
export function renderWidget(snapshot: PlaceSnapshot, options: RenderOptions): string {
  const title = placeTitle(snapshot);
  const rows = options.pathogens
    .map((p) => {
      const s = snapshot.wastewater.series[p];
      const latest = s?.latest;
      const level = latest?.level ?? "no-data";
      const rank = levelRank(level);
      const info = PATHOGEN_INFO[p];
      const detail = latest
        ? `WVAL ${formatValue(latest.value, 2)} · ${latest.sites} site${latest.sites === 1 ? "" : "s"} · wk ${formatShortWeek(latest.week)}`
        : "No reporting sites";
      return `<li class="row">
  <span class="name"><span class="dot" style="background:rgb(var(--s-${p}))" aria-hidden="true"></span>${escapeHtml(info.label)}</span>
  <span class="badge lv${rank}">${meter(rank)}${escapeHtml(LEVEL_LABEL[level])}</span>
  <span class="meta"><span>${escapeHtml(latest && s ? `${TREND[s.trend]} · ${detail}` : detail)}</span>${spark(
    (s?.points ?? []).slice(-12).map((pt) => pt.value),
    `rgb(var(--s-${p}))`,
  )}</span>
</li>`;
    })
    .join("");

  const ai = snapshot.summary.ai;
  // A pre-generated AI summary covers all viruses, so it is only shown when all are selected.
  const showAi = ai != null && options.pathogens.length === 3;
  let summaryHtml: string;
  if (showAi && ai) {
    summaryHtml = `<p class="ai">AI-written weekly summary</p>${ai.text
      .split(/\n{2,}/)
      .map((p) => `<p>${escapeHtml(p.trim())}</p>`)
      .join("")}`;
  } else {
    // The rows already show wastewater levels; the text adds the headline, hospital context
    // and prevention steps.
    const summary = buildSummary({
      place: snapshot.place,
      nationalWeekEnd: snapshot.wastewater.weekEnd,
      wastewater: snapshot.wastewater.series,
      hospital: snapshot.hospital,
      pathogens: options.pathogens,
    });
    const hospital = summary.lines.filter((l) => l.startsWith("New hospital admissions"));
    summaryHtml = `<p><strong>${escapeHtml(summary.headline)}</strong></p>${
      hospital.length
        ? `<ul class="notes">${hospital.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>`
        : ""
    }<p class="prevent">${escapeHtml(summary.prevention.join(" "))}</p>`;
  }

  return `<section class="card" role="region" aria-label="${escapeHtml(`Wastewater and respiratory trends for ${title}`)}">
<header>
  <div><p class="eyebrow">This week · wastewater</p><h2>${escapeHtml(title)}</h2></div>
  <span class="week">Week ending ${escapeHtml(formatWeek(snapshot.wastewater.weekEnd))}</span>
</header>
<div class="body">
  <ul class="rows">${rows}</ul>
  <div class="summary">${summaryHtml}</div>
</div>
<footer>
  <span>Data: CDC NWSS &amp; NHSN · Public-health information, not medical advice.</span>
  <a href="${escapeHtml(options.moreUrl)}" target="_blank" rel="noopener">Full trends on OutbreakLens<span class="sr"> (opens in a new tab)</span></a>
</footer>
</section>`;
}
