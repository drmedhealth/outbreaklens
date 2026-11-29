/**
 * Site-wide constants. The production domain lives in exactly one place, `DEFAULT_SITE_URL`
 * (the brand is OutbreakLens; the site is served at episurveillance.com), overridable at build
 * time with `NEXT_PUBLIC_SITE_URL`.
 */
export const DEFAULT_SITE_URL = "https://episurveillance.com";
export const REPO_URL = "https://github.com/drmedhealth/outbreaklens";

const LOCAL_HOST = /^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(?:\/|$)/i;

/**
 * Resolves the public site URL used for canonical links, OpenGraph, sitemap and embed snippets.
 * A production build never points at localhost, so a stray `.env` cannot ship broken embeds.
 */
export function resolveSiteUrl(envUrl: string | undefined, nodeEnv: string | undefined): string {
  const candidate = envUrl?.trim();
  if (!candidate) return DEFAULT_SITE_URL;
  if (nodeEnv === "production" && LOCAL_HOST.test(candidate)) return DEFAULT_SITE_URL;
  return candidate.replace(/\/+$/, "");
}

export const SITE_URL = resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL, process.env.NODE_ENV);

export const SITE = {
  name: "OutbreakLens",
  title: "OutbreakLens: wastewater and respiratory trends for your community",
  tagline: "What's circulating in your community, in plain language.",
  description:
    "Open CDC wastewater surveillance and respiratory data (COVID-19, flu, RSV) for any US state or county, with plain-language weekly summaries. Free, open source and embeddable by health departments.",
  url: SITE_URL,
  repoUrl: REPO_URL,
  issuesUrl: `${REPO_URL}/issues`,
  newIssueUrl: `${REPO_URL}/issues/new/choose`,
  developer: "Dr. Nilesh Panchal",
  license: "MIT",
} as const;
