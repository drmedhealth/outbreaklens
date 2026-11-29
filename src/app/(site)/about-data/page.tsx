import type { Metadata } from "next";
import Link from "next/link";

import { PageHero } from "@/components/layout/PageHero";
import { LevelLegend } from "@/components/ui/Level";
import { DATASETS } from "@/lib/data/datasets";
import { LEVEL_LABEL, LEVELS, PATHOGEN_INFO, PATHOGENS, WVAL_CUTOFFS } from "@/lib/data/levels";

export const metadata: Metadata = {
  title: "About the data",
  description:
    "Which CDC datasets OutbreakLens uses, how wastewater viral activity levels are defined, update cadence, lags, gaps and limitations.",
  alternates: { canonical: "/about-data" },
};

function range(i: number, cut: readonly number[]): string {
  if (i === 0) return `up to ${cut[0]}`;
  if (i === LEVELS.length - 1) return `above ${cut[3]}`;
  return `${cut[i - 1]} to ${cut[i]}`;
}

export default function AboutDataPage() {
  return (
    <>
      <PageHero eyebrow="About the data" title="Where the numbers come from, and their limits">
        Everything on OutbreakLens comes from CDC open data on data.cdc.gov, fetched by your
        browser. Nothing is invented, modelled or filled in. When there is no data, we say so.
      </PageHero>

      <div className="container-page grid grid-cols-1 gap-10 py-12 lg:grid-cols-[1fr_18rem]">
        <article className="prose-ol max-w-3xl">
          <h2 id="datasets">Datasets</h2>
          <div className="not-prose relative my-5 overflow-x-auto rounded-3xl border border-line/30">
            <table className="table-clean min-w-[640px]">
              <caption className="sr-only">CDC datasets used by OutbreakLens</caption>
              <thead>
                <tr>
                  <th scope="col">Dataset</th>
                  <th scope="col">ID</th>
                  <th scope="col">Used for</th>
                  <th scope="col">Updates</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <a className="link" href={DATASETS.wval.url}>
                      {DATASETS.wval.name}
                    </a>
                  </td>
                  <td className="font-mono">{DATASETS.wval.id}</td>
                  <td>Wastewater levels per site, aggregated by state, county and nationally</td>
                  <td>{DATASETS.wval.cadence}</td>
                </tr>
                <tr>
                  <td>
                    <a className="link" href={DATASETS.hospital.url}>
                      {DATASETS.hospital.name}
                    </a>
                  </td>
                  <td className="font-mono">{DATASETS.hospital.id}</td>
                  <td>Hospital admission rates and CDC levels, state and national</td>
                  <td>{DATASETS.hospital.cadence}</td>
                </tr>
                <tr>
                  <td>
                    <a className="link" href={DATASETS.positivity.url}>
                      {DATASETS.positivity.name}
                    </a>
                  </td>
                  <td className="font-mono">{DATASETS.positivity.id}</td>
                  <td>National lab test positivity (national page only)</td>
                  <td>{DATASETS.positivity.cadence}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            All three are public-domain US government data served by the Socrata SODA API with open
            CORS headers, so your browser queries CDC directly. OutbreakLens also saves a weekly
            JSON snapshot of a few places (for embeds and as an offline fallback); pages say when
            you are looking at a snapshot.
          </p>

          <h2 id="wval">What the wastewater viral activity level means</h2>
          <p>
            People shed viral genetic material in stool whether or not they have symptoms or get
            tested. Treatment plants sample incoming sewage, labs measure the virus, and CDC
            normalises the result for flow and population. CDC then compares each site with its own
            history: the <strong>wastewater viral activity level (WVAL)</strong> measures how far
            the current week sits above that site&apos;s own low baseline (CDC describes the
            baseline as a low percentile of the site&apos;s past results, recalculated
            periodically). Because every site is compared with itself, levels can be compared across
            sites that test in different ways. CDC turns the WVAL into five categories using
            virus-specific cut-offs (see{" "}
            <a className="link" href="https://www.cdc.gov/nwss/about-data.html">
              CDC&apos;s method notes
            </a>
            ):
          </p>
          <div className="not-prose relative my-5 overflow-x-auto rounded-3xl border border-line/30">
            <table className="table-clean min-w-[520px]">
              <caption className="sr-only">WVAL cut-offs by virus</caption>
              <thead>
                <tr>
                  <th scope="col">Level</th>
                  {PATHOGENS.map((p) => (
                    <th key={p} scope="col">
                      {PATHOGEN_INFO[p].label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {LEVELS.map((l, i) => (
                  <tr key={l}>
                    <th
                      scope="row"
                      className="!bg-transparent !text-sm !font-semibold !text-ink !normal-case"
                    >
                      {LEVEL_LABEL[l]}
                    </th>
                    {PATHOGENS.map((p) => (
                      <td key={p} className="font-mono">
                        {range(i, WVAL_CUTOFFS[p])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <LevelLegend className="not-prose mb-4" />
          <p>
            CDC does not list these cut-offs in the dataset metadata. OutbreakLens verified them
            against CDC&apos;s own published category for every site-week since late 2024; a unit
            test pins them. If CDC changes its method, site badges (which use CDC&apos;s own
            category) stay correct and the cut-offs here will be updated.
          </p>

          <h2 id="aggregation">How states and counties are calculated</h2>
          <ul>
            <li>
              <strong>State and national:</strong> the median WVAL of all sites in that area for the
              week, the same summary CDC uses for its own maps, then categorised with the cut-offs
              above. CDC&apos;s own state map can differ slightly because it may weight or filter
              sites.
            </li>
            <li>
              <strong>County:</strong> the median WVAL of every site whose sewershed serves the
              county. Plants often serve several counties, so neighbouring counties can share sites.
            </li>
            <li>
              <strong>Week over week:</strong> &ldquo;rising&rdquo; or &ldquo;falling&rdquo; means
              the level category changed, or the WVAL moved by at least 15% and at least 0.5 units.
              Smaller moves are &ldquo;about the same&rdquo;. A missing previous week means no
              comparison.
            </li>
          </ul>

          <h2 id="caveats">Caveats and limitations</h2>
          <ul>
            <li>
              <strong>Lag.</strong> CDC publishes on Fridays for the week that ended the Saturday
              before or earlier, so the newest data are usually 6 to 14 days old.
            </li>
            <li>
              <strong>Coverage gaps.</strong> Only participating plants report. Some states have few
              or no sites in a given week (they appear grey, meaning no data, not zero virus). Rural
              areas and people on septic systems are under-represented.
            </li>
            <li>
              <strong>Not case counts.</strong> Wastewater shows community trends. It cannot say how
              many people are sick, who is sick, or how severe illness is.
            </li>
            <li>
              <strong>Influenza.</strong> Wastewater levels are for influenza A. Hospital data and
              test positivity include all influenza types.
            </li>
            <li>
              <strong>Hospital data</strong> come only from hospitals that reported that week and
              are not revised after publication. County pages show the state&apos;s hospital data.
            </li>
            <li>
              <strong>Revisions.</strong> CDC can revise wastewater data; a week can change after it
              first appears.
            </li>
            <li>
              <strong>AI summaries</strong> are optional extras written from the same numbers and
              checked against wording rules. The rule-based summary is the reference.
            </li>
          </ul>

          <h2 id="wording">How summaries are worded</h2>
          <p>
            Summaries describe community levels and trends and CDC&apos;s general prevention steps:
            staying up to date with vaccines, testing when sick, staying home when sick, handwashing
            and ventilation. They never give individual medical advice or diagnoses and avoid fear
            language. OutbreakLens is public-health information, not medical advice.
          </p>
          <p>
            Learn more from CDC at{" "}
            <a className="link" href="https://www.cdc.gov/nwss/">
              cdc.gov/nwss
            </a>{" "}
            and{" "}
            <a className="link" href="https://www.cdc.gov/respiratory-viruses/">
              cdc.gov/respiratory-viruses
            </a>
            .
          </p>
        </article>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <nav aria-label="On this page" className="card p-5 text-sm">
            <p className="font-display font-bold">On this page</p>
            <ul className="mt-3 space-y-2">
              {[
                ["datasets", "Datasets"],
                ["wval", "What the level means"],
                ["aggregation", "States and counties"],
                ["caveats", "Caveats"],
                ["wording", "Wording"],
              ].map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="text-muted hover:text-ink hover:underline">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <Link href="/explore" className="btn btn-primary btn-sm mt-5 w-full">
              Explore the map
            </Link>
          </nav>
        </aside>
      </div>
    </>
  );
}
