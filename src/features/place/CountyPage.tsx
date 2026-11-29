"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { PageHero } from "@/components/layout/PageHero";
import { EmptyState } from "@/components/ui/States";
import { countyLabel, parsePlaceId } from "@/lib/data/model";
import { stateByCode } from "@/lib/data/states";

import { PlaceView } from "./PlaceView";

/** County pages are client-routed (`/county?state=CA&name=Los Angeles`): there are too many to pre-render. */
export function CountyPage() {
  const params = useSearchParams();
  const stateCode = params.get("state") ?? "";
  const name = params.get("name")?.trim() ?? "";
  const state = stateByCode(stateCode);
  const place = state && name ? parsePlaceId(`${state.code}:${name}`) : null;

  if (!place || !state) {
    return (
      <div className="container-page py-16">
        <EmptyState title="Which county?">
          This link is missing a state or county name. Start from the{" "}
          <Link href="/explore" className="link">
            map
          </Link>{" "}
          and pick a state, then a county.
        </EmptyState>
      </div>
    );
  }
  return (
    <>
      <PageHero
        eyebrow={`County · ${state.name}`}
        title={
          <>
            {countyLabel(name)}, <span className="text-sun">{state.code}</span>
          </>
        }
      >
        Wastewater results from the treatment plants that serve this county. Hospital data are
        statewide.{" "}
        <Link
          href={`/state/${state.code.toLowerCase()}`}
          className="font-semibold text-sun underline"
        >
          Back to {state.name}
        </Link>
      </PageHero>
      <PlaceView place={place} />
    </>
  );
}
