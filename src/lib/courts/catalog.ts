/**
 * National court catalogue used by the filing picker and every court
 * listing in the app. Built from the Judicial Service of Ghana's official
 * "Dedicated Email Addresses for the Courts" directory (326 courts across
 * all 16 regions).
 *
 * Every directory entry maps onto one of the five court levels
 * (`CourtType`): High Court divisions (Commercial, Land, Criminal, etc.)
 * remain High Court, and the Family & Juvenile Court sits at the District
 * Court / Magistrate level. Each physical court keeps its own record — no
 * entries are merged.
 *
 * The 13 legacy seed courts keep their original IDs and names so existing
 * portal data, demo accounts, tests and links continue to resolve.
 */
import directoryJson from "@/data/ghana-courts-directory.json";
import type { CourtType, Region } from "../types";

interface RawDirectoryCourt {
  type: string;
  division: string | null;
  registry: string | null;
  location: string | null;
  email: string;
}

interface RawDirectoryRegion {
  region: string;
  counts: Record<string, string>;
  courts: RawDirectoryCourt[];
}

interface RawDirectoryData {
  regions: RawDirectoryRegion[];
}

export interface CatalogCourt {
  id: string;
  name: string;
  type: CourtType;
  region: Region;
  district: string;
}

const data = directoryJson as unknown as RawDirectoryData;

interface LegacySpec {
  id: string;
  name: string;
  type: CourtType;
  region: Region;
  district: string;
  /** Directory entry identity: published court type + location. */
  dirType: string;
  dirLocation: string;
}

/** Seed courts that predate the national directory. IDs are load-bearing. */
const LEGACY_COURTS: LegacySpec[] = [
  { id: "c-supreme", name: "Supreme Court of Ghana", type: "Supreme Court", region: "Greater Accra", district: "Accra", dirType: "Supreme Court", dirLocation: "Accra" },
  { id: "c-acc-hi", name: "High Court, Accra", type: "High Court", region: "Greater Accra", district: "Accra Metropolitan", dirType: "High Court - General Jurisdiction", dirLocation: "Law Court Complex, Accra" },
  { id: "c-acc-ci", name: "Circuit Court, Accra", type: "Circuit Court", region: "Greater Accra", district: "Accra Metropolitan", dirType: "Circuit Court", dirLocation: "Accra" },
  { id: "c-acc-di", name: "District Court, Adjabeng", type: "District Court", region: "Greater Accra", district: "Accra Metropolitan", dirType: "District Court", dirLocation: "Adjabeng" },
  { id: "c-kum-hi", name: "High Court, Kumasi", type: "High Court", region: "Ashanti", district: "Kumasi Metropolitan", dirType: "High Court - General", dirLocation: "Kumasi" },
  { id: "c-kum-di", name: "District Court, Asokwa", type: "District Court", region: "Ashanti", district: "Kumasi Metropolitan", dirType: "District Court", dirLocation: "Asokwa" },
  { id: "c-kofo-di", name: "District Court, Koforidua", type: "District Court", region: "Eastern", district: "New Juaben", dirType: "District Court", dirLocation: "Koforidua" },
  { id: "c-tema-ci", name: "Circuit Court, Tema", type: "Circuit Court", region: "Greater Accra", district: "Tema Metropolitan", dirType: "Circuit Court", dirLocation: "Tema" },
  { id: "c-tam-hi", name: "High Court, Tamale", type: "High Court", region: "Northern", district: "Tamale Metropolitan", dirType: "High Court - General", dirLocation: "Tamale" },
  { id: "c-cape-di", name: "District Court, Cape Coast", type: "District Court", region: "Central", district: "Cape Coast Metropolitan", dirType: "District Court", dirLocation: "Cape Coast" },
  { id: "c-tak-ci", name: "Circuit Court, Takoradi", type: "Circuit Court", region: "Western", district: "Sekondi-Takoradi Metropolitan", dirType: "Circuit Court", dirLocation: "Takoradi" },
  { id: "c-hofa", name: "Court of Appeal, Accra", type: "Court of Appeal", region: "Greater Accra", district: "Accra Metropolitan", dirType: "Court of Appeal", dirLocation: "Accra" },
  { id: "c-kum-coa", name: "Court of Appeal, Kumasi", type: "Court of Appeal", region: "Ashanti", district: "Kumasi Metropolitan", dirType: "Court of Appeal", dirLocation: "Kumasi" },
];

function legacyKey(region: string, dirType: string, dirLocation: string): string {
  return `${region}|${dirType}|${dirLocation}`;
}

const legacyByKey = new Map(
  LEGACY_COURTS.map((spec) => [legacyKey(spec.region, spec.dirType, spec.dirLocation), spec]),
);

/** Map an official directory label onto one of the five court levels. */
export function courtTypeOf(rawType: string): CourtType {
  if (rawType === "Supreme Court") return "Supreme Court";
  if (rawType === "Court of Appeal") return "Court of Appeal";
  if (rawType.startsWith("High Court")) return "High Court";
  if (rawType === "Circuit Court") return "Circuit Court";
  // District Courts and the Family & Juvenile Court sit at the Magistrate level.
  return "District Court";
}

/** Shorten the published registry locality for display names. */
function displayLocation(location: string): string {
  if (location === "Law Court Complex, Accra") return "Accra";
  return location;
}

/** Deterministic, human-readable-ish name for a directory entry. */
function directoryCourtName(region: string, c: RawDirectoryCourt): string {
  const raw = c.type;
  const loc = displayLocation(c.location ?? region);
  if (raw === "Supreme Court") return "Supreme Court of Ghana";
  if (raw === "Court of Appeal") return `Court of Appeal, ${loc}`;
  if (raw === "High Court - General") return `High Court, ${loc}`;
  if (raw.startsWith("High Court - ")) {
    return `High Court (${raw.slice("High Court - ".length)}), ${loc}`;
  }
  if (raw === "High Court") return `High Court, ${loc}`;
  if (
    raw === "District Court" &&
    region === "Greater Accra" &&
    loc === "Tema" &&
    (c.registry ?? "").startsWith("TDC")
  ) {
    return "District Court, Tema (TDC)";
  }
  return `${raw}, ${loc}`;
}

/** FNV-1a 32-bit × 2 — stable short hash for IDs (kept browser-safe). */
function hashKey(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0")).slice(0, 12);
}

let cached: CatalogCourt[] | null = null;

/** All 326 courts of Ghana, in the directory's published order. */
export function courtCatalog(): CatalogCourt[] {
  if (cached) return cached;

  const out: CatalogCourt[] = [];
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();

  for (const regionRow of data.regions) {
    const region = regionRow.region as Region;
    for (const raw of regionRow.courts) {
      const location = raw.location ?? "";
      const legacy = legacyByKey.get(legacyKey(region, raw.type, location));
      if (legacy) {
        out.push({
          id: legacy.id,
          name: legacy.name,
          type: legacy.type,
          region: legacy.region,
          district: legacy.district,
        });
        seenIds.add(legacy.id);
        seenNames.add(`${legacy.region}|${legacy.name}`);
        continue;
      }

      const canonical = [
        region,
        raw.type,
        raw.division ?? "",
        raw.registry ?? "",
        location,
        raw.email,
      ].join("|");
      let id = `c-dir-${hashKey(canonical)}`;
      let suffix = 2;
      while (seenIds.has(id)) {
        id = `c-dir-${hashKey(canonical)}-${suffix}`;
        suffix += 1;
      }

      let name = directoryCourtName(region, raw);
      if (seenNames.has(`${region}|${name}`)) {
        // Future-proofing for duplicated localities: qualify with registry.
        const qualifier = (raw.registry ?? raw.email.split("@")[0] ?? "").replace(/\s*Registry\s*$/i, "");
        name = `${name} (${qualifier})`;
      }
      let nameSuffix = 2;
      while (seenNames.has(`${region}|${name}`)) {
        name = `${directoryCourtName(region, raw)} (${nameSuffix})`;
        nameSuffix += 1;
      }

      seenIds.add(id);
      seenNames.add(`${region}|${name}`);
      out.push({
        id,
        name,
        type: courtTypeOf(raw.type),
        region,
        // The directory publishes registry localities; use them as the district.
        district: location || region,
      });
    }
  }

  cached = out;
  return out;
}
