<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# OutbreakLens: rules for contributors and coding agents

OutbreakLens is a static, open-source public-health dashboard of **CDC open data**: wastewater
viral activity (NWSS) plus respiratory trends (NHSN hospital admissions, NREVSS positivity) for
COVID-19, influenza and RSV, by nation, state and county, with plain-language weekly summaries and
an embeddable widget for health departments.

## Non-negotiable product rules

1. **Never invent numbers.** Every value comes from a CDC dataset listed in `docs/DATA.md`.
   Missing data is "No data" (grey), never zero, never interpolated or estimated.
2. **Public-health information, not medical advice.** Text describes community levels, trends
   and CDC's general prevention steps (vaccination, testing, staying home when sick, handwashing,
   ventilation). Never diagnose, never give personal or treatment advice, never use fear language
   ("alarming", "surge", "skyrocketing").
3. **The deterministic summary is always present** and needs no key. AI text is optional, generated
   only from aggregate public numbers, and must pass `checkAiText` before it is shown or saved.
4. **No tracking.** No accounts, cookies, analytics, third-party scripts or CDN fonts. Theme and AI
   settings may use localStorage; API keys only via `src/lib/crypto/keyStore.ts`.
5. **AI calls are BYOK and browser-direct** (or from the weekly GitHub Action with a repository
   secret). Never add an OutbreakLens server or proxy.
6. **Embeds never talk to the host page**: no events, `postMessage`, `dataLayer`, or reading host
   DOM. All widget text is escaped.
7. **Network allow-list**: `data.cdc.gov` and the four AI provider APIs. A new destination needs
   the CSP in `render.yaml`, `SECURITY.md` and the privacy page updated.
8. **Accessible.** WCAG 2.2 AA. Level colours are always paired with a text label and the
   5-segment meter. Charts need keyboard reading and a data table; the map needs the list view.
   All motion off under `prefers-reduced-motion`; the 3D hero is decorative with a 2D fallback.
9. **Design**: solid colours from the tokens in `src/app/globals.css` only (no gradients). Fonts:
   Plus Jakarta Sans (display), Inter (body), JetBrains Mono (numbers).

## Next.js notes

Static export (`output: "export"`, `trailingSlash: true`). Route `params` are async; use the
global `PageProps<"/route">` helper (`npm run typecheck` runs `next typegen` first). `next lint`
no longer exists; use `npm run lint`. `scripts/flatten-segment-prefetch.mjs` runs after the build
so static hosts serve the per-segment prefetch files.

## Layout

| Path                 | What                                                                       |
| -------------------- | -------------------------------------------------------------------------- |
| `src/lib/data/`      | Dataset ids, SODA client, zod schemas, levels, aggregation, snapshots      |
| `src/lib/summary/`   | Deterministic summary (contract with tests) and AI prompt/wording guard    |
| `src/lib/ai/`        | BYOK adapters (Anthropic SDK default, OpenAI, Gemini, OpenRouter)          |
| `src/lib/crypto/`    | AES-GCM key vault with a non-extractable device key                        |
| `src/components/`    | Design system, `LineChart`, `USMap`, 3D hero                               |
| `src/features/`      | Page-level features                                                        |
| `src/app/(site)/`    | Routes with header and footer; `src/app/widget/` is the bare iframe page   |
| `widget/`            | `<outbreak-lens>` web component, built by Vite to `public/embed/`          |
| `scripts/`           | `weekly-summaries.ts`, `record-fixtures.ts`, `build-map.ts`, static server |
| `config/places.json` | Places pre-generated weekly                                                |
| `public/data/`       | Committed static snapshots (seed data, refreshed by the weekly Action)     |

## Code standards

TypeScript strict with `noUncheckedIndexedAccess`; no `any`, no non-null `!`, inline type-only
imports. `npm run lint` (zero warnings), `npm run typecheck`, `npm test` and `npm run test:e2e`
must pass. Prettier, 100 columns. Comments explain _why_. Unit tests sit next to the code as
`*.test.ts`. E2E tests must never depend on live CDC: use `e2e/fixtures/cdc.json`.
