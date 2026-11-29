# Contributing to OutbreakLens

Thanks for helping! OutbreakLens turns CDC surveillance data into calm, plain-language community
information. Contributions of code, data checks, docs and translations are welcome.

## Ground rules

1. **Never invent numbers.** Every figure must trace back to a CDC dataset. Missing data are shown
   as "no data", never as zero or as an estimate.
2. **Public-health information, not medical advice.** Text describes community levels and trends
   and CDC's general prevention steps. No diagnosis, no personal or treatment advice, no fear
   language.
3. **No tracking.** No accounts, cookies, analytics, third-party scripts or new network
   destinations. A new destination needs a CSP update in `render.yaml` and a docs update.
4. **Accessible by default.** WCAG 2.2 AA. Colour is never the only signal; every interaction works
   by keyboard; motion is off under `prefers-reduced-motion`.
5. **Solid colours from the tokens** in `src/app/globals.css` (no gradients; CI checks this).

## Getting started

```bash
npm install
npm run dev            # http://localhost:3201
```

Before opening a pull request:

```bash
npm run lint && npm run typecheck && npm test
npm run build && npm run test:e2e
npm run format
```

## Where things live

- Data access and methods: `src/lib/data/` (see `docs/DATA.md`). Changed a query? Re-record the
  e2e fixtures with `npm run fixtures:record`.
- Summary wording: `src/lib/summary/deterministic.ts` (tests pin the phrasing).
- AI prompt and wording guard: `src/lib/summary/prompt.ts`.
- Embed: `widget/src/` (vanilla TypeScript, Shadow DOM, built by Vite).

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`,
`data:` ...). Keep pull requests focused and include light and dark, desktop and mobile
screenshots for UI changes.

By contributing you agree that your contributions are licensed under the MIT License.
