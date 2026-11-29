import type { Metadata } from "next";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/States";
import { CountyPage } from "@/features/place/CountyPage";

export const metadata: Metadata = {
  title: "County wastewater trends",
  description:
    "CDC wastewater viral activity levels for the treatment plants that serve a US county, with a plain-language weekly summary.",
};

export default function CountyRoute() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-16">
          <Skeleton className="h-12 w-80 rounded-full" />
        </div>
      }
    >
      <CountyPage />
    </Suspense>
  );
}
