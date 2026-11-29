import { HeartHandshake, Star, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import QRCode from "qrcode";

import { PageHero } from "@/components/layout/PageHero";
import { CopyButton } from "@/components/ui/CopyButton";
import { SITE } from "@/lib/config/site";
import { SUPPORT, supportButtons } from "@/lib/support";

export const metadata: Metadata = {
  title: "Support the project",
  description:
    "OutbreakLens is free and open source. Donations help cover hosting, data review and development.",
  alternates: { canonical: "/support" },
};

/** QR codes are rendered at build time as plain SVG (no network, no JS). */
function qrSvg(value: string): Promise<string> {
  return QRCode.toString(value, {
    type: "svg",
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#000000", light: "#ffffff" },
  });
}

const CRYPTO = [
  {
    id: "btc",
    name: "Bitcoin (BTC)",
    address: SUPPORT.btc,
    uri: `bitcoin:${SUPPORT.btc}`,
    note: "Native SegWit (bc1) address. Send only BTC on the Bitcoin network.",
  },
  {
    id: "eth",
    name: "Ethereum (ETH)",
    address: SUPPORT.eth,
    uri: `ethereum:${SUPPORT.eth}`,
    note: "Send on Ethereum mainnet only.",
  },
] as const;

const BUTTON_STYLE = ["btn-primary", "btn-sun", "btn-pop"] as const;

export default async function SupportPage() {
  const codes = await Promise.all(CRYPTO.map((c) => qrSvg(c.address)));
  return (
    <>
      <PageHero
        eyebrow="Support the project"
        title={
          <>
            Keep OutbreakLens <span className="text-sun">free for everyone</span>
          </>
        }
      >
        OutbreakLens is free for the public and for health departments, and always will be. If it
        helps you or your community, a donation helps cover hosting, data review and development
        time. Thank you, whatever you decide.
      </PageHero>
      <div className="container-page flex max-w-4xl flex-col gap-6 py-12">
        <section aria-labelledby="give-title" className="card-sticker p-6 sm:p-7">
          <h2 id="give-title" className="flex items-center gap-3 text-2xl">
            <span className="grid size-10 place-items-center rounded-2xl bg-pop-soft text-ink">
              <HeartHandshake aria-hidden className="size-5" />
            </span>
            One-off or monthly
          </h2>
          <p className="mt-2 mb-5 text-muted">Pick whichever is easiest for you.</p>
          <ul className="flex flex-wrap gap-3">
            {supportButtons().map((b, i) => (
              <li key={b.id}>
                <a
                  href={b.href}
                  target="_blank"
                  rel="noreferrer"
                  className={`btn ${BUTTON_STYLE[i] ?? "btn-outline"}`}
                >
                  {b.label}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div
          role="note"
          className="flex gap-3 rounded-2xl border-2 border-warn/50 bg-warn-soft p-4 text-sm text-ink"
        >
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-warn" />
          <p>
            Only send to the addresses shown on the official site or the official GitHub repository
            ({SITE.repoUrl.replace("https://", "")}). Forks may change them.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {CRYPTO.map((c, i) => (
            <section
              key={c.id}
              aria-labelledby={`${c.id}-title`}
              className="card flex flex-col gap-3 p-6"
            >
              <h2 id={`${c.id}-title`} className="text-lg">
                {c.name}
              </h2>
              <a
                href={c.uri}
                role="img"
                aria-label={`QR code for the ${c.name} address`}
                className="mx-auto block w-48 rounded-xl border-2 border-ink bg-white p-1"
                // Trusted: SVG generated at build time by `qrcode` from a pinned constant.
                dangerouslySetInnerHTML={{ __html: codes[i] ?? "" }}
              />
              <code className="block rounded-lg bg-surface-2 p-2 font-mono text-xs break-all text-ink select-all">
                {c.address}
              </code>
              <p className="text-xs text-muted">{c.note}</p>
              <CopyButton text={c.address} label="Copy address" className="w-fit" />
            </section>
          ))}
        </div>

        <p className="text-muted">
          Other ways to help:{" "}
          <a
            className="link inline-flex items-center gap-1"
            href={SITE.repoUrl}
            target="_blank"
            rel="noreferrer"
          >
            <Star aria-hidden className="size-3.5" /> star the project on GitHub
          </a>
          , tell your local health department about it, report data issues, or contribute code.
        </p>
      </div>
    </>
  );
}
