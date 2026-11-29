import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHero } from "@/components/layout/PageHero";
import { Skeleton } from "@/components/ui/States";
import { Compare } from "@/features/compare/Compare";

export const metadata: Metadata = {
  title: "Compare places",
  description:
    "Compare CDC wastewater viral activity levels for COVID-19, flu A and RSV across two to four US states or counties.",
  alternates: { canonical: "/compare" },
};

export default function ComparePage() {
  return (
    <>
      <PageHero
        eyebrow="Compare"
        title={
          <>
            Two to four places, <span className="text-sun">one chart</span>
          </>
        }
      >
        Put states, counties or the whole country side by side. The link updates as you go, so you
        can share exactly what you see.
      </PageHero>
      <Suspense
        fallback={
          <div className="container-page py-10">
            <Skeleton className="h-96 rounded-3xl" />
          </div>
        }
      >
        <Compare />
      </Suspense>
    </>
  );
}
