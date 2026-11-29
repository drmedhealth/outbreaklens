import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/layout/PageHero";
import { PlaceView } from "@/features/place/PlaceView";
import { parsePlaceId } from "@/lib/data/model";
import { STATES, stateByCode } from "@/lib/data/states";

export const dynamicParams = false;

export function generateStaticParams() {
  return STATES.map((s) => ({ code: s.code.toLowerCase() }));
}

export async function generateMetadata({ params }: PageProps<"/state/[code]">): Promise<Metadata> {
  const { code } = await params;
  const state = stateByCode(code);
  if (!state) return {};
  return {
    title: `${state.name} wastewater and respiratory trends`,
    description: `This week's CDC wastewater viral activity levels for COVID-19, flu A and RSV in ${state.name}, with county sewersheds, hospital admissions and a plain-language summary.`,
    alternates: { canonical: `/state/${state.code.toLowerCase()}` },
  };
}

export default async function StatePage({ params }: PageProps<"/state/[code]">) {
  const { code } = await params;
  const place = parsePlaceId(code);
  const state = stateByCode(code);
  if (!place || !state) notFound();
  return (
    <>
      <PageHero eyebrow={`State · ${state.code}`} title={state.name}>
        Wastewater viral activity, week-over-week change and hospital admissions from CDC open data,
        with a plain-language summary for this week.
      </PageHero>
      <PlaceView place={place} />
    </>
  );
}
