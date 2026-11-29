# OutbreakLens

**What's circulating in your community, in plain language.**

OutbreakLens is a free, open-source public-health dashboard built on CDC open data. It shows
**wastewater surveillance** (CDC NWSS) and respiratory trends for **COVID-19, influenza and RSV**
for the whole US, any state, or any county with a reporting treatment plant, and writes a short,
calm **"This week" summary** anyone can read. Health departments can **embed** it on their own
site with one script tag or an iframe.

- No accounts, no cookies, no analytics, no tracking. The data are aggregate and public.
- Works with no AI key. AI explanations are optional and use **your own key** (BYOK).
- Public-health information, not medical advice.

> Live at <https://episurveillance.com> · Repository: <https://github.com/drmedhealth/outbreaklens> · Developed by Dr. Nilesh Panchal ·
> MIT licensed

## Screenshots

| Home (light)                                  | State page (dark)                                   |
| --------------------------------------------- | --------------------------------------------------- |
| ![Home](docs/screenshots/home-1280-light.png) | ![California](docs/screenshots/state-1280-dark.png) |

| Compare                                             | Embed builder                                   |
| --------------------------------------------------- | ----------------------------------------------- |
| ![Compare](docs/screenshots/compare-1280-light.png) | ![Embed](docs/screenshots/embed-1280-light.png) |

## Features

- **National map**: animated choropleth of state wastewater viral activity levels, with a
  sortable list view for keyboard and screen-reader users.
- **State and county pages**: current level and week-over-week change per virus, 26-week trend
  charts with CDC level bands, NHSN hospital admissions, sampling-site table, data freshness.
- **This week summary**: deterministic, rule-based plain-language text from the numbers. Always
  present, no key needed.
- **Explain this week (BYOK)**: optional AI write-up via Anthropic (default, `claude-opus-5-5`),
  OpenAI, Google Gemini or OpenRouter, called straight from the browser.
- **Compare**: 2 to 4 states, counties or the US on one chart; shareable URL.
- **Embed**: `<outbreak-lens>` web component (Shadow DOM) or iframe, with live preview and
  copy-paste snippet. Pre-generated weekly summaries mean embeds need no key.
- **Weekly GitHub Action**: fetches CDC data, writes static JSON snapshots and, if a secret is
  set, AI-written summaries.
- **Accessible and calm**: WCAG 2.2 AA target, level colours always paired with text and a
  5-segment meter, charts with keyboard reading and data tables, all motion off under
  `prefers-reduced-motion`.

## How it works

```
 Treatment plants ──► CDC NWSS ──► data.cdc.gov (SODA API, CORS open)
                                         │
              ┌──────────────────────────┼──────────────────────────┐
              ▼                          ▼                          ▼
     Browser (live pages)     GitHub Action (weekly)        <outbreak-lens> embed
     zod-validated fetch,     snapshots -> public/data      reads snapshot, falls back
     median per state/county  + optional AI summary         to live CDC
              │
              ▼
   Deterministic summary (always)  +  optional BYOK AI explanation
```

There is no OutbreakLens server. The site is a Next.js static export.

## Data sources

| Dataset                                                                       | ID          | Updates         |
| ----------------------------------------------------------------------------- | ----------- | --------------- |
| CDC Wastewater Viral Activity Level for SARS-CoV-2, Influenza A and RSV       | `atcp-73re` | Weekly, Fridays |
| Weekly Hospital Respiratory Admission Levels and Rates by Jurisdiction (NHSN) | `vdzy-6i9v` | Weekly, Fridays |
| Percent of Tests Positive for Viral Respiratory Pathogens (NREVSS)            | `seuz-s2cv` | Weekly          |

Fields, level cut-offs, aggregation rules and caveats (lag, coverage gaps, revisions) are in
[docs/DATA.md](docs/DATA.md) and on the site's **About the data** page.

## Embed it

Pick a place, viruses and theme on `/embed`, or write the snippet yourself:

```html
<script src="https://episurveillance.com/embed/outbreaklens.js" defer></script>
<outbreak-lens place="CA:Los Angeles" pathogens="covid,flu,rsv" theme="auto"></outbreak-lens>
```

| Attribute   | Values                                                           |
| ----------- | ---------------------------------------------------------------- |
| `place`     | `US`, a state code (`CA`), or `STATE:County` as CDC spells it    |
| `pathogens` | Any of `covid,flu,rsv` (default all)                             |
| `theme`     | `light`, `dark` or `auto` (follows the visitor's system setting) |

Or an iframe: `<iframe src="https://episurveillance.com/widget/?place=CA&theme=light" ...>`.

The widget renders in Shadow DOM, sets no cookies, sends credential-less requests only to the
OutbreakLens site and data.cdc.gov, and never dispatches events or `postMessage` to the host page.
A demo page lives at `/embed/demo.html`.

## Bring your own key (BYOK)

Settings lets each visitor add a key for Anthropic, OpenAI, Gemini or OpenRouter, test the
connection and remove it. Keys are encrypted with AES-GCM using a **non-extractable Web Crypto
device key** stored in IndexedDB; only ciphertext reaches localStorage. Requests go straight from
the browser to the provider. Only the place's aggregate public numbers are sent. See
[SECURITY.md](SECURITY.md).

## Development

Requires Node 22+.

```bash
npm install
npm run dev          # http://localhost:3201
npm run lint         # zero warnings
npm run typecheck
npm test             # Vitest unit tests
npm run build        # embed bundle + static export to out/
npm run test:e2e     # Playwright smoke tests against out/ (CDC mocked with fixtures)
npm run preview      # serve out/ locally
```

Other scripts: `npm run snapshots` (regenerate `public/data`), `npm run fixtures:record`
(refresh the e2e CDC fixtures), `npm run build:map` (regenerate state shapes from us-atlas).

### Configuration

| Setting              | Where                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------- |
| Site URL             | `DEFAULT_SITE_URL` in `src/lib/config/site.ts`, overridable with `NEXT_PUBLIC_SITE_URL` |
| Pre-generated places | `config/places.json`                                                                    |
| CSP and headers      | `render.yaml`                                                                           |

## Deploy to Render

1. Push the repository to GitHub and create a **Blueprint** in Render from `render.yaml`. It
   builds a free static site (`npm ci && npm run build`, publish `out/`).
2. The Blueprint attaches `episurveillance.com` and `www.episurveillance.com` and sets
   `NEXT_PUBLIC_SITE_URL=https://episurveillance.com`. Point DNS at Render (apex ALIAS/A record,
   `www` CNAME). To deploy elsewhere, change `DEFAULT_SITE_URL` and the env var together.
3. The CSP in `render.yaml` allows network requests only to data.cdc.gov and the four AI
   provider APIs. `/embed/*` and `/data/*` are served with open CORS so other sites can embed.

## Weekly summaries (GitHub Actions)

`.github/workflows/weekly-summaries.yml` runs every Saturday and on manual dispatch. It runs
`npm run snapshots`, validates the output and commits `public/data/` if anything changed (which
redeploys the site).

To get AI-written summaries for embeds, add a repository secret in **Settings > Secrets and
variables > Actions**:

- `ANTHROPIC_API_KEY` (preferred; model `claude-opus-5-5`, override with the variable
  `ANTHROPIC_MODEL`), or
- `OPENAI_API_KEY` (model `gpt-5.5`, override with `OPENAI_MODEL`).

Without a secret, the deterministic summary is used. AI text that breaks the wording rules is
discarded automatically. Edit `config/places.json` to choose which places are pre-generated.

## Project layout

| Path                     | What                                                             |
| ------------------------ | ---------------------------------------------------------------- |
| `src/lib/data/`          | CDC dataset clients, zod schemas, levels, aggregation, snapshots |
| `src/lib/summary/`       | Deterministic summary and AI prompt + wording checks             |
| `src/lib/ai/`, `crypto/` | BYOK providers and encrypted key storage                         |
| `src/components/`        | Design system, charts, map, 3D hero                              |
| `src/features/`          | Page features (place, explore, compare, embed, settings)         |
| `src/app/`               | Next.js routes                                                   |
| `widget/`                | `<outbreak-lens>` web component (Vite build to `public/embed`)   |
| `scripts/`               | Snapshot generator, fixture recorder, map builder, static server |
| `e2e/`                   | Playwright smoke tests and recorded CDC fixtures                 |

## Support

OutbreakLens is free. If it helps you, see the [/support](https://episurveillance.com/support) page
or star the repository.

## License

[MIT](LICENSE) © 2026 Dr. Nilesh Panchal. CDC data are in the public domain; OutbreakLens is not
affiliated with or endorsed by CDC.
