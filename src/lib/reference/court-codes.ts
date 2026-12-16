import codesJson from "@/data/court-codes.json";

/**
 * Judicial Service of Ghana regional court codes — official table published
 * at judicial.gov.gh (see `source` for provenance and capture date).
 * Court names are lightly normalised; `publishedName` keeps the wording in
 * the original table where it differs. Read-only public data.
 */

export interface CourtCodeEntry {
  /** Numeric court code as published, e.g. "7140". */
  code: string;
  /** Normalised court name, e.g. "District Court, Cape Coast". */
  name: string;
  /** Derived court level: District / Circuit / High / Court of Appeal / Supreme Court. */
  type: string;
  region: string;
  division?: string;
  /** Original published spelling when normalisation changed it. */
  publishedName?: string;
}

export interface CourtCodeRegion {
  region: string;
  courts: CourtCodeEntry[];
}

interface CourtCodesData {
  source: {
    title: string;
    publisher: string;
    url: string;
    captured: string;
    coverage: string;
  };
  meta: {
    description: string;
    courtsTotal: number;
    regionsTotal: number;
    duplicateCodes: string[];
    duplicateNames: string[];
    verificationNote: string;
  };
  regions: CourtCodeRegion[];
}

const data = codesJson as unknown as CourtCodesData;

/** Display order for the court-level filter. */
const TYPE_ORDER = [
  "Supreme Court",
  "Court of Appeal",
  "High Court",
  "Circuit Court",
  "District Court",
];

export function courtCodesSource() {
  return data.source;
}

export function courtCodesMeta() {
  return data.meta;
}

export function courtCodeRegions(): string[] {
  return data.regions.map((r) => r.region);
}

/** Court types present in the dataset, in seniority order. */
export function courtCodeTypes(): string[] {
  const present = new Set<string>();
  for (const r of data.regions) for (const c of r.courts) present.add(c.type);
  const ordered = TYPE_ORDER.filter((t) => present.has(t));
  const extra = [...present].filter((t) => !TYPE_ORDER.includes(t)).sort();
  return [...ordered, ...extra];
}

export function courtCodesTotal(
  regions: CourtCodeRegion[] = data.regions,
): number {
  return regions.reduce((n, r) => n + r.courts.length, 0);
}

/** Per-region groupings, optionally filtered by region, court type or search text. */
export function listCourtCodeRegions(
  filters: { region?: string; type?: string; q?: string } = {},
): CourtCodeRegion[] {
  const { region, type, q } = filters;
  const needle = q?.trim().toLowerCase();

  return data.regions
    .filter((r) => !region || r.region === region)
    .map((r) => {
      let courts = r.courts;
      if (type) courts = courts.filter((c) => c.type === type);
      if (needle) {
        courts = courts.filter((c) =>
          [c.code, c.name, c.publishedName, c.region, c.type, c.division]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(needle)),
        );
      }
      return { region: r.region, courts };
    })
    .filter((r) => r.courts.length > 0);
}

/** All entries matching a numeric court code (the source repeats some codes). */
export function findCourtsByCode(code: string): CourtCodeEntry[] {
  const needle = code.replace(/\s+/g, "").trim();
  if (!needle) return [];
  return data.regions.flatMap((r) =>
    r.courts.filter((c) => c.code === needle),
  );
}

/** Codes that appear more than once in the published table. */
export function duplicateCourtCodes(): string[] {
  return data.meta.duplicateCodes;
}
