import type { Metadata } from "next";

import { PageHero } from "@/components/layout/PageHero";

export const metadata: Metadata = {
  title: "Privacy",
  description: "OutbreakLens has no accounts, no cookies, no analytics and no tracking.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Privacy" title="Nothing about you, by design">
        OutbreakLens shows aggregate public data. There is nothing personal to collect, and we
        don&apos;t try.
      </PageHero>
      <article className="container-page prose-ol max-w-3xl py-12">
        <h2>What we collect</h2>
        <p>
          Nothing. OutbreakLens is a static website with no server-side code, no accounts, no
          cookies, no analytics, no advertising and no tracking pixels.
        </p>
        <h2>Where your browser connects</h2>
        <ul>
          <li>
            <strong>This site</strong>, to load its pages, scripts and weekly JSON snapshots. The
            static host may keep standard server logs (such as IP address and time) for security,
            under its own policy.
          </li>
          <li>
            <strong>data.cdc.gov</strong>, to fetch public CDC data. Requests carry no cookies and
            no referrer. CDC&apos;s own privacy policy applies to that request.
          </li>
          <li>
            <strong>An AI provider you choose</strong> (Anthropic, OpenAI, Google or OpenRouter),
            only if you add your own key and press &ldquo;Explain this week&rdquo;. Only the public,
            aggregate numbers for that place are sent. The provider&apos;s terms apply.
          </li>
        </ul>
        <h2>What is stored in your browser</h2>
        <ul>
          <li>Your light/dark theme choice (localStorage).</li>
          <li>Your AI provider and model choice (localStorage), if you set one.</li>
          <li>
            Your API key, if you add one: encrypted with a non-extractable AES-GCM key kept in
            IndexedDB. You can remove it at any time in Settings.
          </li>
        </ul>
        <p>CDC data are cached in memory for the current tab only and are never written to disk.</p>
        <h2>Embeds</h2>
        <p>
          The <code>&lt;outbreak-lens&gt;</code> embed and the iframe set no cookies, collect
          nothing, and never send events or messages to the page they are on, so a host site&apos;s
          analytics cannot observe them. They load only the OutbreakLens snapshot and, if needed,
          CDC open data.
        </p>
        <h2>Contact</h2>
        <p>Questions or concerns? Open an issue on GitHub.</p>
      </article>
    </>
  );
}
