import type { Pathogen } from "@/lib/data/levels";

/** Builds the copy-paste embed snippet (web component or iframe). */
export type EmbedTheme = "light" | "dark" | "auto";
export type EmbedFormat = "component" | "iframe";

export function snippetFor(options: {
  siteUrl: string;
  place: string;
  pathogens: readonly Pathogen[];
  theme: EmbedTheme;
  format: EmbedFormat;
  height: number;
}): string {
  const pathogens = options.pathogens.join(",");
  if (options.format === "iframe") {
    const query = new URLSearchParams({ place: options.place, pathogens, theme: options.theme });
    return `<iframe\n  src="${options.siteUrl}/widget/?${query.toString()}"\n  title="Wastewater and respiratory trends for ${options.place}"\n  width="100%" height="${options.height}" loading="lazy"\n  style="border:0;max-width:560px"\n  referrerpolicy="no-referrer"\n></iframe>`;
  }
  return `<script src="${options.siteUrl}/embed/outbreaklens.js" defer></script>\n<outbreak-lens\n  place="${options.place}"\n  pathogens="${pathogens}"\n  theme="${options.theme}"\n></outbreak-lens>`;
}
