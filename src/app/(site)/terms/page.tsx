import type { Metadata } from "next";

import { PageHero } from "@/components/layout/PageHero";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms of use for OutbreakLens, an open-source public-health information tool.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <PageHero eyebrow="Terms" title="Plain terms for a public tool">
        Short version: it is free, open source, provided as is, and it is not medical advice.
      </PageHero>
      <article className="container-page prose-ol max-w-3xl py-12">
        <h2>Public-health information, not medical advice</h2>
        <p>
          OutbreakLens presents community-level surveillance data from the US Centers for Disease
          Control and Prevention (CDC). It does not diagnose, treat or give advice about any
          individual. Decisions about your own health should be made with a qualified healthcare
          provider. In an emergency, call 911.
        </p>
        <h2>Data</h2>
        <p>
          Data come from CDC open datasets and may be delayed, incomplete or revised. OutbreakLens
          is not affiliated with or endorsed by CDC. We do not guarantee accuracy, completeness or
          availability. Summaries, including optional AI-written ones, are generated automatically
          from the data and may contain mistakes; the underlying numbers and CDC are the reference.
        </p>
        <h2>Bring-your-own-key AI</h2>
        <p>
          If you add an AI provider key, requests are made from your browser to that provider under
          your account and its terms, and any charges are yours.
        </p>
        <h2>Embedding</h2>
        <p>
          Health departments and others may embed OutbreakLens freely. Please keep the attribution
          link and the &ldquo;not medical advice&rdquo; notice visible.
        </p>
        <h2>License and warranty</h2>
        <p>
          The software is released under the MIT License and provided &ldquo;as is&rdquo;, without
          warranty of any kind. To the extent permitted by law, the authors are not liable for any
          claim or damages arising from its use.
        </p>
      </article>
    </>
  );
}
