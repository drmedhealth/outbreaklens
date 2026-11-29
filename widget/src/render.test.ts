import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { PlaceSnapshotSchema } from "@/lib/data/model";
import { snippetFor } from "@/lib/embed/snippet";

import { escapeHtml, renderWidget } from "./render";

const snapshot = PlaceSnapshotSchema.parse(
  JSON.parse(readFileSync(join(process.cwd(), "public/data/places/ca--los-angeles.json"), "utf8")),
);

describe("widget render", () => {
  it("escapes HTML", () => {
    expect(escapeHtml(`<img src=x onerror="a">'`)).toBe(
      "&lt;img src=x onerror=&quot;a&quot;&gt;&#39;",
    );
  });

  it("renders the selected viruses with text labels and the not-medical-advice notice", () => {
    const html = renderWidget(snapshot, {
      pathogens: ["covid", "rsv"],
      moreUrl: "https://example.org/x",
    });
    expect(html).toContain("Los Angeles County, CA");
    expect(html).toContain("COVID-19");
    expect(html).toContain("RSV");
    expect(html).not.toContain(">Flu A<");
    expect(html).toContain("not medical advice");
    expect(html).toMatch(/Very low|Low|Moderate|High|Very high|No data/);
  });

  it("never embeds an injected place name unescaped", () => {
    const evil = {
      ...snapshot,
      place: { ...snapshot.place, kind: "state" as const, name: "<script>x</script>" },
    };
    expect(renderWidget(evil, { pathogens: ["covid"], moreUrl: "https://e.org" })).not.toContain(
      "<script>x",
    );
  });
});

describe("embed snippet", () => {
  it("builds a web component snippet", () => {
    const s = snippetFor({
      siteUrl: "https://o.org",
      place: "CA",
      pathogens: ["covid", "flu"],
      theme: "dark",
      format: "component",
      height: 520,
    });
    expect(s).toContain('<script src="https://o.org/embed/outbreaklens.js" defer></script>');
    expect(s).toContain('pathogens="covid,flu"');
    expect(s).toContain('theme="dark"');
  });

  it("builds an iframe snippet with an encoded place", () => {
    const s = snippetFor({
      siteUrl: "https://o.org",
      place: "CA:Los Angeles",
      pathogens: ["rsv"],
      theme: "auto",
      format: "iframe",
      height: 520,
    });
    expect(s).toContain("https://o.org/widget/?place=CA%3ALos+Angeles&pathogens=rsv&theme=auto");
    expect(s).toContain('referrerpolicy="no-referrer"');
  });
});
