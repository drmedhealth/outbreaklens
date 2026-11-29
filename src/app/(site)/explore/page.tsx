import type { Metadata } from "next";

import { PageHero } from "@/components/layout/PageHero";
import { PlaceSearch } from "@/components/ui/PlaceSearch";
import { MapPanel } from "@/features/explore/MapPanel";
import { PlaceView } from "@/features/place/PlaceView";
import { NATION } from "@/lib/data/model";

export const metadata: Metadata = {
  title: "Explore the map",
  description:
    "National map of CDC wastewater viral activity levels for COVID-19, flu A and RSV, with trends, hospital admissions and lab test positivity.",
  alternates: { canonical: "/explore" },
};

export default function ExplorePage() {
  return (
    <>
      <PageHero
        eyebrow="Explore · United States"
        title={
          <>
            Find your state, <span className="text-sun">see the trend</span>
          </>
        }
        aside={<PlaceSearch tone="navy" className="w-full lg:w-96" />}
      >
        Wastewater viral activity by state for the latest CDC week. Select a state on the map or in
        the list to open its trends and counties.
      </PageHero>
      <div className="container-page pt-10">
        <MapPanel />
      </div>
      <div className="container-page pt-14">
        <p className="eyebrow">National detail</p>
        <h2 className="section-title mt-3">United States</h2>
      </div>
      <PlaceView place={NATION} />
    </>
  );
}
