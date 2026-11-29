import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHero } from "@/components/layout/PageHero";
import { Skeleton } from "@/components/ui/States";
import { EmbedBuilder } from "@/features/embed/EmbedBuilder";

export const metadata: Metadata = {
  title: "Embed for health departments",
  description:
    "Add a weekly wastewater and respiratory summary to your health department website with one script tag or an iframe. No cookies, no tracking.",
  alternates: { canonical: "/embed" },
};

export default function EmbedPage() {
  return (
    <>
      <PageHero
        eyebrow="For health departments"
        title={
          <>
            Embed this week&apos;s trends, <span className="text-sun">one line of code</span>
          </>
        }
      >
        Choose a place, the viruses you report on and a theme. Paste the snippet into any page of
        your site. It updates itself every week from CDC open data.
      </PageHero>
      <Suspense
        fallback={
          <div className="container-page py-10">
            <Skeleton className="h-96 rounded-3xl" />
          </div>
        }
      >
        <EmbedBuilder />
      </Suspense>
    </>
  );
}
