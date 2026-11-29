# Data sources and methods

OutbreakLens only shows numbers that come from CDC open data. Nothing is modelled, smoothed,
imputed or invented. When a place has no data, the UI and summaries say so.

All datasets are served by the Socrata SODA API on `data.cdc.gov`. Each endpoint was checked
(November 2026) to return data and to send `Access-Control-Allow-Origin: *`, so browsers query CDC
directly.

## Datasets

| Dataset                                                                        | ID          | Grain                      | Cadence                      | Used for                                        |
| ------------------------------------------------------------------------------ | ----------- | -------------------------- | ---------------------------- | ----------------------------------------------- |
| CDC Wastewater Viral Activity Level for SARS-CoV-2, Influenza A and RSV (NWSS) | `atcp-73re` | Site x week x pathogen     | Weekly, Fridays              | All wastewater levels (site, county, state, US) |
| Weekly Hospital Respiratory Admission Levels and Rates by Jurisdiction (NHSN)  | `vdzy-6i9v` | Jurisdiction x week        | Weekly, Fridays; not revised | Hospital admissions per 100k and CDC levels     |
| Percent of Tests Positive for Viral Respiratory Pathogens (NREVSS)             | `seuz-s2cv` | National x week x pathogen | Weekly; provisional          | National test positivity (national page only)   |

Related datasets that were checked but not used: `j9g8-acpt`, `ymmh-divb`, `45cq-cw4i`
(per-sample concentrations for SARS-CoV-2, influenza A and RSV; too granular for this product),
`2ew6-ywp6` and `g653-rqe2` (older SARS-CoV-2 metric datasets, last updated August 2026),
`ua7e-t2fy` / `mpgq-jmmr` (full NHSN HRD metrics; `vdzy-6i9v` already carries the CDC levels),
`rgnm-fkqb` (NREVSS by HHS region and state, many pathogens).

### `atcp-73re` fields used

| Field                | Meaning                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------- |
| `state_territory`    | Full jurisdiction name, e.g. `California` (despite the metadata mentioning abbreviations) |
| `counties_served`    | Comma-separated county names, e.g. `Los Angeles, Ventura` (no FIPS codes)                 |
| `site`               | Anonymous, stable plant id, e.g. `ID:113`                                                 |
| `population_served`  | Estimated population served by the site                                                   |
| `source`             | Reporting program(s), e.g. `State_Territory`, `CDC_Verily`, `WastewaterSCAN`              |
| `site_wval`          | The site's wastewater viral activity level for the week                                   |
| `site_wval_category` | CDC's category: Very Low, Low, Moderate, High, Very High                                  |
| `week_end`           | MMWR week end date (Saturday)                                                             |
| `pathogen_target`    | `SARS-CoV-2`, `Influenza A virus` or `RSV`                                                |
| `date_updated`       | Processing timestamp ("as of")                                                            |

History starts in January 2022 (SARS-CoV-2, influenza A) and March 2022 (RSV). In the week
ending 2026-11-14, roughly 2,200 site-pathogen rows were reported from 48 jurisdictions.

### `vdzy-6i9v` fields used

`jurisdiction` (USPS code or `USA`), `weekendingdate`, `totalconf{c19,flu,rsv}newadmper100k` and
`totalconf{c19,flu,rsv}newadmper100klevel` (Very Low to Very High, or Data Unavailable). The
dataset starts in April 2026; earlier weeks are in the archived NHSN datasets. The flu columns
count all influenza, not only influenza A.

## How CDC defines the wastewater viral activity level

CDC compares each site's normalised viral concentration with that site's own baseline (a low
percentile of its historical results, recalculated periodically) and publishes the result as
the WVAL. Categories use pathogen-specific cut-offs. CDC does not list the cut-offs in the dataset
metadata, so they were derived from CDC's own categories in `atcp-73re` (every site-week since
September 2024 falls exactly into these ranges) and pinned in `src/lib/data/levels.test.ts`:

| Level     | SARS-CoV-2  | Influenza A  | RSV        |
| --------- | ----------- | ------------ | ---------- |
| Very low  | <= 2.6      | <= 2.4       | <= 1.7     |
| Low       | 2.6 to 4.9  | 2.4 to 5.5   | 1.7 to 3.4 |
| Moderate  | 4.9 to 7.9  | 5.5 to 10.2  | 3.4 to 5.4 |
| High      | 7.9 to 11.6 | 10.2 to 15.6 | 5.4 to 8.1 |
| Very high | > 11.6      | > 15.6       | > 8.1      |

Site badges always use CDC's own `site_wval_category`; the cut-offs are only applied to
OutbreakLens aggregates.

## Aggregation

- **State and national:** median of site WVALs for the week, computed server-side by SODA
  (`median(site_wval)` grouped by `state_territory`, `pathogen_target`, `week_end`).
- **County:** median of every site whose `counties_served` list contains the county (exact,
  case-insensitive match after splitting; the SoQL `LIKE` filter only narrows the download).
- **Week over week:** compares the latest week with the immediately preceding week. "Rising" or
  "falling" requires a change of category, or a change of at least 15% and at least 0.5 WVAL
  units. Otherwise "about the same". A missing previous week gives "no comparison".
- **History:** 26 weeks; weeks without a reading are drawn as gaps, never interpolated.

CDC's own state map may differ slightly from the OutbreakLens median because CDC can weight or
exclude sites (for example sites with too few recent samples).

## Caveats

- **Lag:** published Fridays for the week ending the previous Saturday or earlier (typically 6 to
  14 days old). Every view shows the week and CDC's update date.
- **Coverage:** only participating plants report; some states have few or no sites in a given
  week. Rural areas and households on septic systems are under-represented. Grey means no data.
- **Not case counts:** wastewater reflects community shedding, not the number of sick people.
- **Revisions:** wastewater values can be revised. NHSN level data are not revised.
- **Puerto Rico** is listed but is not drawn on the Albers USA map; it appears in the list view.

## Static snapshots

`npm run snapshots` (and the weekly GitHub Action) writes:

- `public/data/national-map.json`: latest state levels for the map (fallback for the home page).
- `public/data/places/<slug>.json`: full place snapshots for `config/places.json`, including the
  deterministic summary and, when a repository secret is set, an AI summary that passed the
  wording checks in `src/lib/summary/prompt.ts`.
- `public/data/index.json`: list of pre-generated places.

The browser always tries live CDC data first and falls back to these files when CDC is
unreachable, labelling the view as a saved snapshot. The embed widget prefers the snapshot (no CDC
call per visitor) unless it is more than 10 days old.
