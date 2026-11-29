import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Code2,
  FileText,
  KeyRound,
  LineChart,
  Map as MapIcon,
  Sparkles,
  Waves,
} from "lucide-react";
import Link from "next/link";

import { Reveal, Tilt } from "@/components/motion/Motion";
import { HomeHero } from "@/features/home/HomeHero";
import { NationalSnapshot } from "@/features/home/NationalSnapshot";
import { SITE_URL } from "@/lib/config/site";

const FEATURES = [
  {
    icon: Waves,
    title: "Wastewater first",
    body: "CDC's wastewater viral activity levels for COVID-19, flu A and RSV, by state, county and treatment plant.",
    tone: "bg-sky-soft text-primary",
  },
  {
    icon: FileText,
    title: "Plain-language summary",
    body: 'Every place gets a short "This week" summary written from the numbers by transparent rules. No key needed.',
    tone: "bg-sun-soft text-sun-ink dark:text-sun",
  },
  {
    icon: LineChart,
    title: "Trends you can read",
    body: "Animated, accessible charts with CDC level bands, week-over-week change, data tables and freshness dates.",
    tone: "bg-pop-soft text-ink",
  },
  {
    icon: Building2,
    title: "Hospital context",
    body: "NHSN hospital admission levels sit next to wastewater, so a rising signal is read in context.",
    tone: "bg-ok-soft text-ok",
  },
  {
    icon: Sparkles,
    title: "Optional AI explainer",
    body: "Bring your own Anthropic, OpenAI, Gemini or OpenRouter key for a friendlier write-up of the same public numbers.",
    tone: "bg-pop-soft text-ink",
  },
  {
    icon: Code2,
    title: "One-line embed",
    body: "Health departments drop a web component or iframe on their site, pre-generated weekly with no key.",
    tone: "bg-sky-soft text-primary",
  },
] as const;

const STEPS = [
  {
    n: "01",
    title: "Sewage is sampled",
    body: "Treatment plants collect samples a few times a week. Labs measure viral genetic material, which people shed whether or not they feel sick.",
  },
  {
    n: "02",
    title: "CDC computes a level",
    body: "CDC compares each site with its own baseline and publishes a wastewater viral activity level (WVAL) every Friday on data.cdc.gov.",
  },
  {
    n: "03",
    title: "OutbreakLens explains it",
    body: "Your browser fetches the open data directly, groups sites by state or county and writes a calm, plain-language summary.",
  },
] as const;

const FAQ = [
  {
    q: "Is this medical advice?",
    a: "No. OutbreakLens shows community-level public-health information from CDC open data. It cannot tell anyone whether they are sick. For questions about your own health, talk to a healthcare provider.",
  },
  {
    q: "How current is the data?",
    a: "CDC updates wastewater and hospital data weekly, on Fridays. The newest week is usually one to two weeks old by the time it is published. Every page shows the week the data cover and when CDC last updated them.",
  },
  {
    q: "Why is my county missing?",
    a: "Wastewater surveillance only covers communities whose treatment plants take part. If no plant serving your county reported in the last six months, OutbreakLens says so instead of guessing. Statewide data are often still available.",
  },
  {
    q: 'What does a "high" level mean?',
    a: "CDC's levels (very low to very high) describe how much virus is in wastewater compared with each site's own history. Higher levels usually mean more infections in the community. They are not case counts.",
  },
  {
    q: "Do you collect any data about me?",
    a: "No. There are no accounts, cookies, analytics or tracking. Your browser talks to data.cdc.gov directly. If you add an AI key it is encrypted on your device and sent only to the provider you choose.",
  },
  {
    q: "Can my health department embed this?",
    a: "Yes, free. The Embed page builds a snippet for your place, viruses and theme. Weekly summaries are pre-generated, so visitors to your site need no key and you need no server.",
  },
] as const;

export default function HomePage() {
  return (
    <>
      <HomeHero />

      {/* Marquee of principles */}
      <div
        className="overflow-hidden border-y-2 border-navy-deep bg-sun py-3 text-sun-ink"
        aria-hidden
      >
        <div className="flex w-max gap-10 font-display text-sm font-extrabold tracking-wide uppercase motion-safe:animate-marquee">
          {Array.from({ length: 2 }, (_, k) => (
            <div key={k} className="flex gap-10">
              {[
                "CDC open data",
                "No cookies",
                "No accounts",
                "No tracking",
                "Plain language",
                "WCAG 2.2 AA",
                "Embeddable",
                "Open source · MIT",
                "Bring your own AI key",
              ].map((t) => (
                <span key={t} className="inline-flex items-center gap-10">
                  {t}
                  <span className="size-2 rounded-full bg-pop" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section className="container-page py-20" aria-labelledby="snapshot-title">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">Live national snapshot</p>
          <h2 id="snapshot-title" className="section-title mt-4">
            The US this week, <span className="mark-sun">from the sewers up</span>
          </h2>
          <p className="section-sub">
            Each state is coloured by the median wastewater viral activity level of its reporting
            sites. Select a state for its trends and counties, or switch to the list view.
          </p>
        </Reveal>
        <div className="mt-10">
          <NationalSnapshot />
        </div>
      </section>

      <section className="relative overflow-hidden bg-surface py-20" aria-labelledby="what-title">
        <div aria-hidden className="dot-layer absolute inset-0 text-line/30" />
        <div className="container-page relative">
          <Reveal className="max-w-3xl">
            <p className="eyebrow">What it is</p>
            <h2 id="what-title" className="section-title mt-4">
              Community health signals, <span className="mark-pop">without the jargon</span>
            </h2>
            <p className="section-sub">
              OutbreakLens is a free, open-source window on CDC surveillance data. It shows where
              COVID-19, flu and RSV are circulating and whether they are rising, in words a
              neighbour would use.
            </p>
          </Reveal>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <Reveal as="li" key={f.title} delay={(i % 3) * 0.08}>
                <Tilt className="card h-full p-6 transition-shadow duration-300 hover:shadow-lift">
                  <span className={`grid size-12 place-items-center rounded-2xl ${f.tone}`}>
                    <f.icon aria-hidden className="size-6" />
                  </span>
                  <h3 className="mt-5 text-xl">{f.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{f.body}</p>
                </Tilt>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page py-20" aria-labelledby="how-title">
        <Reveal className="max-w-3xl">
          <p className="eyebrow">How it works</p>
          <h2 id="how-title" className="section-title mt-4">
            From a sample to a <span className="mark-sun">sentence</span>
          </h2>
        </Reveal>
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.n} delay={i * 0.1} className="relative">
              <div className="card-sticker h-full p-6">
                <span className="font-mono text-sm font-bold text-pop">{s.n}</span>
                <h3 className="mt-3 text-2xl">{s.title}</h3>
                <p className="mt-3 leading-relaxed text-muted">{s.body}</p>
              </div>
              {i < STEPS.length - 1 && (
                <ArrowRight
                  aria-hidden
                  className="absolute top-1/2 -right-5 hidden size-6 -translate-y-1/2 text-pop md:block"
                />
              )}
            </Reveal>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/about-data" className="btn btn-outline">
            <BadgeCheck aria-hidden className="size-4" /> About the data and its limits
          </Link>
          <Link href="/settings" className="btn btn-ghost">
            <KeyRound aria-hidden className="size-4" /> Optional AI settings
          </Link>
        </div>
      </section>

      <section
        className="relative overflow-hidden bg-navy-deep py-20 text-on-navy"
        aria-labelledby="hd-title"
      >
        <div aria-hidden className="dot-layer absolute inset-0 text-on-navy/[0.07]" />
        <div
          aria-hidden
          className="absolute -bottom-24 -left-16 size-80 rounded-full bg-pop/20 motion-safe:animate-bob-slow"
        />
        <div className="container-page relative grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full bg-on-navy/10 px-3 py-1 text-xs font-bold tracking-[0.14em] text-sun uppercase">
              For health departments
            </p>
            <h2 id="hd-title" className="mt-4 text-4xl tracking-tight sm:text-5xl">
              Put a weekly wastewater update on your site{" "}
              <span className="text-sun">in one line</span>
            </h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-on-navy/80">
              Pick your state or county, the viruses you report on and a theme. Copy a web component
              or an iframe. It runs in Shadow DOM, sends no cookies, and never emits events your
              site&apos;s trackers could read.
            </p>
            <ul className="mt-6 space-y-2 text-on-navy/85">
              {[
                "Pre-generated weekly summaries: visitors need no AI key",
                "Light, dark or automatic theme to match your site",
                "Falls back to the deterministic summary, always",
              ].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <BadgeCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-sun" /> {t}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/embed" className="btn btn-sun btn-lg">
                Build your embed <ArrowRight aria-hidden className="size-5" />
              </Link>
              <Link href="/explore" className="btn btn-on-navy btn-lg">
                <MapIcon aria-hidden className="size-5" /> Find your place
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            <Tilt className="rounded-4xl border-2 border-on-navy/20 bg-navy p-5 shadow-sticker-pop sm:p-6">
              <div className="mb-4 flex items-center gap-1.5" aria-hidden>
                <span className="size-3 rounded-full bg-pop" />
                <span className="size-3 rounded-full bg-sun" />
                <span className="size-3 rounded-full bg-ok" />
                <span className="ml-3 font-mono text-xs text-on-navy/60">your-health-dept.gov</span>
              </div>
              <pre className="relative overflow-x-auto rounded-2xl bg-navy-deep p-4 font-mono text-[13px] leading-relaxed text-on-navy/90">
                <code>
                  <span className="text-pop">&lt;script</span> <span className="text-sun">src</span>
                  =<span className="text-ok">&quot;{SITE_URL}/embed/outbreaklens.js&quot;</span>{" "}
                  <span className="text-sun">defer</span>
                  <span className="text-pop">&gt;&lt;/script&gt;</span>
                  {"\n"}
                  <span className="text-pop">&lt;outbreak-lens</span>
                  {"\n  "}
                  <span className="text-sun">place</span>=
                  <span className="text-ok">&quot;CA:Los Angeles&quot;</span>
                  {"\n  "}
                  <span className="text-sun">pathogens</span>=
                  <span className="text-ok">&quot;covid,flu,rsv&quot;</span>
                  {"\n  "}
                  <span className="text-sun">theme</span>=
                  <span className="text-ok">&quot;auto&quot;</span>
                  <span className="text-pop">&gt;&lt;/outbreak-lens&gt;</span>
                </code>
              </pre>
            </Tilt>
          </Reveal>
        </div>
      </section>

      <section className="container-page py-20" aria-labelledby="faq-title">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.6fr]">
          <Reveal>
            <p className="eyebrow">FAQ</p>
            <h2 id="faq-title" className="section-title mt-4">
              Good questions
            </h2>
            <p className="section-sub">
              Still curious? Read{" "}
              <Link href="/about-data" className="link">
                about the data
              </Link>{" "}
              or open an issue on GitHub.
            </p>
          </Reveal>
          <div className="flex flex-col gap-3">
            {FAQ.map((f, i) => (
              <Reveal key={f.q} delay={i * 0.04}>
                <details className="group card p-0 open:shadow-lift">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[var(--radius-card)] p-5 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span
                      aria-hidden
                      className="grid size-8 shrink-0 grid-cols-1 place-items-center rounded-full bg-sky-soft text-primary transition-transform duration-300 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="px-5 pb-5 leading-relaxed text-muted">{f.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
