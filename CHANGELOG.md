# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.1.0] - 2026-11-28

### Added

- National map of CDC wastewater viral activity levels (COVID-19, influenza A, RSV) with a list
  view, live from `data.cdc.gov` (dataset `atcp-73re`).
- State pages for all 50 states, DC and Puerto Rico, and client-routed county pages built from the
  sewersheds that serve each county.
- 26-week trend charts with CDC level bands, keyboard reading and data tables; NHSN hospital
  admissions (`vdzy-6i9v`); national NREVSS test positivity (`seuz-s2cv`).
- Deterministic "This week" summaries and optional BYOK AI explanations (Anthropic, OpenAI,
  Gemini, OpenRouter) with AES-GCM encrypted key storage.
- Compare tool for 2 to 4 places.
- `<outbreak-lens>` web component and `/widget/` iframe, with an embed builder and demo page.
- Weekly GitHub Action that writes static snapshots and optional AI summaries to `public/data/`.
- Seed snapshots for the US, California and Los Angeles County.
- Unit tests (Vitest) and Playwright smoke tests with recorded CDC fixtures.
