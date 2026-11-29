/**
 * The CDC open datasets OutbreakLens reads, all served by the Socrata SODA API on data.cdc.gov.
 * Every endpoint was checked to return data and `Access-Control-Allow-Origin: *`, so the browser
 * can query CDC directly with no OutbreakLens server in between. Details: docs/DATA.md.
 */
export const CDC_ORIGIN = "https://data.cdc.gov";

export interface DatasetInfo {
  id: string;
  name: string;
  publisher: string;
  cadence: string;
  url: string;
}

export const DATASETS = {
  wval: {
    id: "atcp-73re",
    name: "CDC Wastewater Viral Activity Level for SARS-CoV-2, Influenza A and RSV",
    publisher: "CDC National Wastewater Surveillance System (NWSS)",
    cadence: "Weekly, Fridays (week ends Saturday; usually about one to two weeks behind)",
    url: "https://data.cdc.gov/d/atcp-73re",
  },
  hospital: {
    id: "vdzy-6i9v",
    name: "Weekly Hospital Respiratory Admission Levels and Rates by Jurisdiction (NHSN)",
    publisher: "CDC National Healthcare Safety Network (NHSN)",
    cadence: "Weekly, Fridays (most recent complete week; not revised later)",
    url: "https://data.cdc.gov/d/vdzy-6i9v",
  },
  positivity: {
    id: "seuz-s2cv",
    name: "Percent of Tests Positive for Viral Respiratory Pathogens (NREVSS)",
    publisher: "CDC National Respiratory and Enteric Virus Surveillance System (NREVSS)",
    cadence: "Weekly (national only, provisional)",
    url: "https://data.cdc.gov/d/seuz-s2cv",
  },
} as const satisfies Record<string, DatasetInfo>;

export type DatasetKey = keyof typeof DATASETS;

/** Builds a SODA query URL. Parameter order is stable so recorded fixtures match exactly. */
export function sodaUrl(dataset: DatasetKey, params: Record<string, string | number>): string {
  const search = Object.entries(params)
    .map(([key, value]) => `$${key}=${encodeURIComponent(String(value))}`)
    .join("&");
  return `${CDC_ORIGIN}/resource/${DATASETS[dataset].id}.json?${search}`;
}

/** Escapes a value for use inside a single-quoted SoQL string literal. */
export function soqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}
