import { Bot, ShieldCheck, Sparkles } from "lucide-react";

import type { Pathogen } from "@/lib/data/levels";
import type { PlaceSnapshot } from "@/lib/data/model";
import { buildSummary } from "@/lib/summary/deterministic";
import { formatWeek } from "@/lib/utils/format";

import { ExplainThisWeek } from "./ExplainThisWeek";

/** "This week" card: the rule-based summary (always), plus any pre-generated or BYOK AI text. */
export function SummaryCard({
  snapshot,
  pathogens,
  showExplain = true,
}: {
  snapshot: PlaceSnapshot;
  pathogens?: readonly Pathogen[];
  showExplain?: boolean;
}) {
  const summary = buildSummary({
    place: snapshot.place,
    nationalWeekEnd: snapshot.wastewater.weekEnd,
    wastewater: snapshot.wastewater.series,
    hospital: snapshot.hospital,
    pathogens,
  });
  const ai = snapshot.summary.ai;
  return (
    <section
      aria-labelledby="this-week"
      className="card-sticker relative overflow-hidden p-6 sm:p-8"
    >
      <div aria-hidden className="absolute -top-10 -right-10 size-36 rounded-full bg-sun-soft" />
      <div className="relative">
        <p className="inline-flex items-center gap-2 rounded-full bg-navy px-3 py-1 text-xs font-bold tracking-[0.14em] text-on-navy uppercase">
          <span aria-hidden className="size-1.5 rounded-full bg-sun" /> This week
        </p>
        <h2 id="this-week" className="mt-4 text-2xl leading-snug sm:text-[1.7rem]">
          {summary.headline}
        </h2>
        <ul className="mt-4 space-y-2.5 text-[1.02rem] leading-relaxed text-ink">
          {summary.lines.map((line) => (
            <li key={line} className="flex gap-3">
              <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-pop" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 rounded-3xl bg-sky-soft p-4 text-sm leading-relaxed text-ink">
          <p className="mb-1 inline-flex items-center gap-1.5 font-display font-bold">
            <ShieldCheck aria-hidden className="size-4 text-primary" /> Everyday prevention
          </p>
          {summary.prevention.map((p) => (
            <p key={p} className="mt-1">
              {p}
            </p>
          ))}
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
          <Bot aria-hidden className="size-3.5" /> Rule-based summary written from the numbers.{" "}
          {summary.disclaimer}
        </p>

        {ai && (
          <div className="mt-5 rounded-3xl bg-pop-soft/70 p-5 dark:bg-pop-soft">
            <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-ink uppercase">
              <Sparkles aria-hidden className="size-3.5" /> Weekly AI summary ·{" "}
              {formatWeek(ai.generatedAt)}
            </p>
            <div className="space-y-3 leading-relaxed whitespace-pre-line text-ink">{ai.text}</div>
            <p className="mt-2 text-xs text-muted">
              Written automatically by {ai.model} from the same public numbers and checked against
              wording rules. The rule-based summary above is the reference.
            </p>
          </div>
        )}
        {showExplain && <ExplainThisWeek snapshot={snapshot} pathogens={pathogens} />}
      </div>
    </section>
  );
}
