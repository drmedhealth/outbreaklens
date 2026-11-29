"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Code2, Database, EyeOff } from "lucide-react";
import Link from "next/link";

import { HeroVisual } from "@/components/hero/HeroVisual";
import { GithubMark } from "@/components/layout/GithubMark";
import { EASE, Magnetic } from "@/components/motion/Motion";
import { LevelBadge } from "@/components/ui/Level";
import { PlaceSearch } from "@/components/ui/PlaceSearch";
import { useNationalMap } from "@/hooks/useCdcData";
import { LEVELS, PATHOGEN_INFO, PATHOGENS } from "@/lib/data/levels";
import { formatShortWeek } from "@/lib/utils/format";

const WORDS_1 = ["What's", "circulating", "in", "your", "community,"];
const WORDS_2 = ["in", "plain", "language."];

function Headline() {
  const reduce = useReducedMotion();
  const word = {
    hidden: { opacity: 0, y: 28 },
    show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
  };
  return (
    <motion.h1
      initial={reduce ? false : "hidden"}
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } }}
      className="font-display text-[2.45rem] leading-[1.02] font-extrabold tracking-[-0.04em] text-on-navy sm:text-6xl lg:text-[4.2rem]"
    >
      <span className="sr-only">What&apos;s circulating in your community, in plain language.</span>
      <span aria-hidden>
        {WORDS_1.map((w) => (
          <motion.span key={w} variants={word} className="mr-[0.22em] inline-block">
            {w}
          </motion.span>
        ))}
        <br className="hidden sm:block" />
        {WORDS_2.map((w) => (
          <motion.span key={w} variants={word} className="mr-[0.22em] inline-block">
            <span className="text-sun">{w}</span>
          </motion.span>
        ))}
      </span>
    </motion.h1>
  );
}

/** Small live card floating over the 3D water: national level per virus. */
function LiveCard() {
  const { state } = useNationalMap();
  const map = state.status === "ready" ? state.data : null;
  const rows = PATHOGENS.map((p) => {
    const counts = new Map<string, number>();
    for (const entry of Object.values(map?.states ?? {})) {
      const level = entry[p]?.level;
      if (level) counts.set(level, (counts.get(level) ?? 0) + 1);
    }
    // Most common state level, ties going to the higher level (the cautious read).
    let top: (typeof LEVELS)[number] | null = null;
    for (const l of LEVELS) {
      const n = counts.get(l) ?? 0;
      if (n > 0 && (top == null || n >= (counts.get(top) ?? 0))) top = l;
    }
    const high = (counts.get("high") ?? 0) + (counts.get("very-high") ?? 0);
    return { p, top, high };
  });
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
      className="w-[min(100%,330px)] rounded-3xl border-2 border-navy-deep bg-surface p-5 text-ink shadow-sticker-sun"
    >
      <div className="flex items-center justify-between">
        <p className="font-display text-sm font-bold">US wastewater this week</p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-2 py-0.5 text-[10px] font-bold tracking-wider text-ok uppercase">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full rounded-full bg-ok motion-safe:animate-ping-slow" />
            <span className="relative inline-flex size-1.5 rounded-full bg-ok" />
          </span>
          {state.status === "ready" && state.source === "snapshot" ? "Snapshot" : "Live"}
        </span>
      </div>
      <ul className="mt-3 space-y-2.5">
        {rows.map(({ p, top, high }) => (
          <li key={p} className="flex items-center justify-between gap-3">
            <span className="font-semibold">{PATHOGEN_INFO[p].label}</span>
            {map ? (
              <span className="flex items-center gap-2">
                <span className="hidden font-mono text-[11px] text-muted sm:inline">
                  {high} high+
                </span>
                <LevelBadge level={top ?? "no-data"} size="sm" />
              </span>
            ) : (
              <span className="skeleton h-6 w-24 rounded-full" />
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-muted">
        Most common state level
        {map?.weekEnd ? ` · week ending ${formatShortWeek(map.weekEnd)}` : ""} · CDC&apos;s
        five-step scale.
      </p>
    </motion.div>
  );
}

export function HomeHero() {
  return (
    <section className="relative overflow-hidden bg-navy-deep text-on-navy">
      <div aria-hidden className="dot-layer absolute inset-0 text-on-navy/[0.07]" />
      {/* On phones the water sits under the content, below the headline, so text stays crisp. */}
      <div className="absolute inset-x-0 top-[48%] bottom-0 opacity-80 lg:top-0 lg:left-[38%] lg:opacity-100">
        <HeroVisual />
      </div>
      <div className="container-page relative grid gap-10 pt-14 pb-16 sm:pt-20 lg:grid-cols-[1.25fr_1fr] lg:pb-24">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full bg-on-navy/10 px-3 py-1 text-xs font-bold tracking-[0.14em] text-sun uppercase"
          >
            <span aria-hidden className="size-1.5 rounded-full bg-pop" /> CDC wastewater · COVID-19
            · Flu · RSV
          </motion.p>
          <div className="mt-5">
            <Headline />
          </div>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45, ease: EASE }}
            className="mt-5 max-w-xl text-lg leading-relaxed text-on-navy/80"
          >
            Weekly wastewater surveillance and hospital data for any US state or county, turned into
            a short summary anyone can read. Free, open source, and embeddable by health departments
            with one line of code.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.55, ease: EASE }}
            className="mt-7 max-w-xl"
          >
            <PlaceSearch tone="navy" />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.65, ease: EASE }}
            className="mt-6 flex flex-wrap gap-3"
          >
            <Magnetic>
              <Link href="/explore" className="btn btn-sun btn-lg">
                Explore the map <ArrowRight aria-hidden className="size-5" />
              </Link>
            </Magnetic>
            <Magnetic>
              <Link href="/embed" className="btn btn-on-navy btn-lg">
                <Code2 aria-hidden className="size-5" /> Embed on your site
              </Link>
            </Magnetic>
          </motion.div>
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-on-navy/75">
            <li className="inline-flex items-center gap-2">
              <Database aria-hidden className="size-4 text-sun" /> CDC open data
            </li>
            <li className="inline-flex items-center gap-2">
              <EyeOff aria-hidden className="size-4 text-pop" /> No cookies, no tracking
            </li>
            <li className="inline-flex items-center gap-2">
              <GithubMark className="size-4 text-on-navy" /> MIT open source
            </li>
          </ul>
        </div>
        <div className="relative flex items-end justify-center lg:justify-end">
          <LiveCard />
        </div>
      </div>
    </section>
  );
}
