import directoryJson from "@/data/ghana-courts-directory.json";

/**
 * National court directory — compiled from the Judicial Service of Ghana's
 * official publication "Dedicated Email Addresses for the Courts"
 * (see `source` for provenance and capture date). Read-only public data.
 */

export interface DirectoryCourt {
  /** Court label as published, e.g. "High Court - General Jurisdiction". */
  type: string;
  /** Enumeration/range as published, e.g. "1 – 13" or "A & B"; null when none. */
  division: string | null;
  /** Registry name(s) as published. */
  registry: string | null;
  /** Registry locality as published. */
  location: string | null;
  /** Official registry email address(es), " ; " separated. */
  email: string;
}

export interface DirectoryRegion {
  region: string;
  /** Official court-count summary tokens from the publication, e.g. {"H/C": "14"}. */
  counts: Record<string, string>;
  courts: DirectoryCourt[];
}

export interface DirectoryData {
  source: {
    title: string;
    url: string;
    pdf: string;
    captured: string;
  };
  meta: { description: string; courtsTotal: number };
  regions: DirectoryRegion[];
}

const data = directoryJson as unknown as DirectoryData;

/** Coarse court types shown in the filter. */
export const DIRECTORY_TYPES = [
  "District Court",
  "Circuit Court",
  "High Court",
  "Court of Appeal",
  "Supreme Court",
  "Family & Juvenile Court",
] as const;

export type DirectoryTypeFilter = string;

const COUNT_LABELS: Record<string, string> = {
  "SP/C": "Supreme",
  "AP/C": "Court of Appeal",
  "H/C": "High Courts",
  "C/C": "Circuit",
  "D/C": "District",
};

export function directorySource() {
  return data.source;
}

/** Per-region groupings, optionally filtered. */
export function listDirectoryRegions(filters: {
  region?: string;
  type?: string;
  q?: string;
} = {}): DirectoryRegion[] {
  const { region, type, q } = filters;
  const needle = q?.trim().toLowerCase();

  return data.regions
    .filter((r) => !region || r.region === region)
    .map((r) => {
      let courts = r.courts;
      if (type) courts = courts.filter((c) => c.type.startsWith(type));
      if (needle) {
        courts = courts.filter((c) =>
          [c.type, c.division, c.registry, c.location, c.email]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(needle)),
        );
      }
      return { region: r.region, counts: r.counts, courts };
    })
    .filter((r) => r.courts.length > 0);
}

/** Human labels for the official count tokens. */
export function countLabels(): Record<string, string> {
  return COUNT_LABELS;
}

export function directoryTotal(regions: DirectoryRegion[] = data.regions): number {
  return regions.reduce((n, r) => n + r.courts.length, 0);
}
