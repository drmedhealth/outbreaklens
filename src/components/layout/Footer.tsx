import { Heart, Star } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { SITE } from "@/lib/config/site";

import { GithubMark } from "./GithubMark";
import { LogoMark } from "./Logo";

const PRODUCT = [
  { href: "/explore", label: "Explore the map" },
  { href: "/compare", label: "Compare places" },
  { href: "/embed", label: "Embed for health departments" },
  { href: "/about-data", label: "About the data" },
  { href: "/settings", label: "AI settings (BYOK)" },
] as const;

export function Footer() {
  return (
    <footer className="relative mt-24 overflow-hidden bg-navy-deep text-on-navy">
      <div aria-hidden className="dot-layer absolute inset-0 text-on-navy/[0.07]" />
      <div
        aria-hidden
        className="absolute -top-24 -right-20 size-72 rounded-full bg-electric/25 motion-safe:animate-bob-slow"
      />
      <div className="container-page relative grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="font-display text-xl font-extrabold">
              Outbreak<span className="text-sun">Lens</span>
            </span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-on-navy/75">
            Plain-language wastewater and respiratory trends from CDC open data. Public-health
            information, not medical advice. No accounts, no cookies, no tracking.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/support" className="btn btn-sun btn-sm">
              <Heart aria-hidden className="size-4" /> Support
            </Link>
            <a
              href={SITE.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-on-navy btn-sm"
            >
              <Star aria-hidden className="size-4 fill-sun text-sun" /> Star on GitHub
            </a>
          </div>
        </div>
        <nav aria-label="Product">
          <h2 className="font-display text-sm font-bold tracking-[0.14em] text-sun uppercase">
            Product
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {PRODUCT.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-on-navy/80 hover:text-on-navy hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="font-display text-sm font-bold tracking-[0.14em] text-sun uppercase">
            Data sources
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-on-navy/80">
            <li>CDC National Wastewater Surveillance System</li>
            <li>CDC NHSN hospital respiratory data</li>
            <li>CDC NREVSS test positivity</li>
            <li>
              <a href="https://data.cdc.gov" className="hover:text-on-navy hover:underline">
                data.cdc.gov
              </a>{" "}
              (public domain)
            </li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-on-navy/10">
        <div className="container-page flex flex-col gap-4 py-6 text-sm md:flex-row md:items-center md:justify-between">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap items-center gap-x-2 gap-y-2 text-on-navy/80">
              <FooterLink href={SITE.repoUrl} external>
                <GithubMark className="size-3.5" /> GitHub
              </FooterLink>
              <Dot />
              <FooterLink href={SITE.repoUrl} external>
                Star on GitHub
              </FooterLink>
              <Dot />
              <FooterLink href={SITE.newIssueUrl} external>
                Report an issue
              </FooterLink>
              <Dot />
              <FooterLink href="/privacy">Privacy</FooterLink>
              <Dot />
              <FooterLink href="/terms">Terms</FooterLink>
              <Dot />
              <FooterLink href="/support">Support</FooterLink>
            </ul>
          </nav>
          <p className="text-on-navy/70">
            Developed by <span className="font-semibold text-on-navy">{SITE.developer}</span> · Open
            source · MIT
          </p>
        </div>
      </div>
    </footer>
  );
}

function Dot() {
  return (
    <li aria-hidden className="text-on-navy/35">
      ·
    </li>
  );
}

function FooterLink({
  href,
  external = false,
  children,
}: {
  href: string;
  external?: boolean;
  children: ReactNode;
}) {
  const className = "inline-flex items-center gap-1.5 hover:text-on-navy hover:underline";
  return (
    <li>
      {external ? (
        <a href={href} target="_blank" rel="noreferrer" className={className}>
          {children}
        </a>
      ) : (
        <Link href={href} className={className}>
          {children}
        </Link>
      )}
    </li>
  );
}
