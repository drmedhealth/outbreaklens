/**
 * <outbreak-lens place="CA:Los Angeles" pathogens="covid,flu,rsv" theme="auto"></outbreak-lens>
 *
 * Embeddable OutbreakLens card. Privacy and host-safety rules:
 * - Renders inside Shadow DOM; styles never leak either way. (Open mode: the content is the
 *   same public aggregate data shown on the page, and it keeps the widget testable.)
 * - Fetches only the OutbreakLens static snapshot and, if none exists, CDC open data, with
 *   `credentials: "omit"`: no cookies, no identifiers, no analytics.
 * - Never dispatches events, never touches `dataLayer` or `postMessage`, never reads the host
 *   page. Host tracking scripts have nothing to observe.
 */
import { parsePathogenList } from "@/lib/data/levels";
import { parsePlaceId, placeHref, type PlaceSnapshot } from "@/lib/data/model";
import { buildPlaceSnapshot, loadStaticSnapshot } from "@/lib/data/snapshot";
import { daysBetween } from "@/lib/utils/format";

import { escapeHtml, renderWidget } from "./render";
import { WIDGET_CSS } from "./styles";

/** Where this script was loaded from: snapshots and links resolve against the same origin. */
const SCRIPT_ORIGIN = (() => {
  const script = document.currentScript;
  if (script instanceof HTMLScriptElement && script.src) {
    try {
      return new URL(script.src).origin;
    } catch {
      /* fall through */
    }
  }
  return process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
})();

/** A pre-generated snapshot older than this is replaced by a live CDC query. */
const MAX_SNAPSHOT_AGE_DAYS = 10;

class OutbreakLensElement extends HTMLElement {
  static observedAttributes = ["place", "pathogens", "theme", "data-origin"];

  readonly #root: ShadowRoot;
  #media: MediaQueryList | null = null;
  #token = 0;

  constructor() {
    super();
    this.#root = this.attachShadow({ mode: "open" });
  }

  connectedCallback(): void {
    this.#media = window.matchMedia("(prefers-color-scheme: dark)");
    this.#media.addEventListener("change", this.#applyTheme);
    this.#applyTheme();
    void this.#load();
  }

  disconnectedCallback(): void {
    this.#media?.removeEventListener("change", this.#applyTheme);
    this.#token++;
  }

  attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null): void {
    if (!this.isConnected || oldValue === newValue) return;
    if (name === "theme") this.#applyTheme();
    else void this.#load();
  }

  #applyTheme = (): void => {
    const theme = this.getAttribute("theme") ?? "auto";
    const dark = theme === "dark" || (theme === "auto" && Boolean(this.#media?.matches));
    // data-theme is an internal styling hook read only by our own Shadow DOM CSS.
    this.dataset.theme = dark ? "dark" : "light";
  };

  #origin(): string {
    return (this.getAttribute("data-origin") || SCRIPT_ORIGIN).replace(/\/+$/, "");
  }

  #paint(body: string): void {
    this.#root.innerHTML = `<style>${WIDGET_CSS}</style>${body}`;
  }

  async #load(): Promise<void> {
    const token = ++this.#token;
    const place = parsePlaceId(this.getAttribute("place") ?? "US");
    const pathogens = parsePathogenList(this.getAttribute("pathogens"));
    if (!place) {
      this.#paint(
        `<div class="card state" role="alert">OutbreakLens: unknown place "${escapeHtml(this.getAttribute("place") ?? "")}". Use "US", a state code such as "CA", or "CA:Los Angeles".</div>`,
      );
      return;
    }
    this.#paint(
      `<div class="card" aria-busy="true"><div class="body"><span class="sr">Loading wastewater data…</span><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div></div>`,
    );
    const origin = this.#origin();
    let snapshot: PlaceSnapshot | null = await loadStaticSnapshot(place.id, {
      base: `${origin}/data`,
    });
    const today = new Date().toISOString().slice(0, 10);
    if (!snapshot || daysBetween(snapshot.generatedAt, today) > MAX_SNAPSHOT_AGE_DAYS) {
      try {
        snapshot = await buildPlaceSnapshot(place);
      } catch {
        // Keep an older snapshot rather than showing nothing.
      }
    }
    if (token !== this.#token) return;
    if (!snapshot) {
      this.#paint(
        `<div class="card state" role="alert">Wastewater data are temporarily unavailable. Please try again later.</div>`,
      );
      return;
    }
    this.#paint(renderWidget(snapshot, { pathogens, moreUrl: `${origin}${placeHref(place)}` }));
  }
}

if (!customElements.get("outbreak-lens")) {
  customElements.define("outbreak-lens", OutbreakLensElement);
}
