import type { Metadata } from "next";

import { PageHero } from "@/components/layout/PageHero";
import { SettingsPanel } from "@/features/settings/SettingsPanel";

export const metadata: Metadata = {
  title: "AI settings (bring your own key)",
  description:
    "Optional: add your own Anthropic, OpenAI, Gemini or OpenRouter key for AI explanations. Keys are encrypted on your device and never sent to OutbreakLens.",
  alternates: { canonical: "/settings" },
  robots: { index: false, follow: true },
};

export default function SettingsPage() {
  return (
    <>
      <PageHero eyebrow="Settings" title="AI explanations, on your terms">
        OutbreakLens never needs a key. If you want a friendlier AI write-up of a week&apos;s
        numbers, bring your own. It stays encrypted in this browser.
      </PageHero>
      <SettingsPanel />
    </>
  );
}
