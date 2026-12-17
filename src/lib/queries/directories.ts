import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getDB } from "@/lib/demo/store";
import { isDemoLawyer } from "@/lib/demo/markers";
import type { LawyerListing, Region } from "@/lib/types";

/**
 * Public directory read helpers.
 *
 * Supabase is an optional system of record: when the organisation has not
 * supplied credentials the app runs in demo mode, and these helpers mirror
 * the Supabase row shapes from the clearly-labelled demo store so the
 * public pages render real content — never a 500. Once credentials are
 * configured the Supabase path takes over automatically.
 */

/** Returns a server Supabase client, or null when credentials are missing
 *  or still the .env.example placeholders (not a valid HTTP URL). */
function optionalSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  } catch {
    return null;
  }
  if (!anon) return null;
  return createClient(url, anon, { auth: { persistSession: false } });
}

export interface LawyerFilters {
  search?: string;
  specialization?: string;
  location?: string;
  is_international?: boolean;
}

export interface JudgeFilters {
  search?: string;
  court_type?: string;
  region?: string;
}

export interface LawFirmFilters {
  search?: string;
  is_international?: boolean;
  country?: string;
}

/* ------------------------------------------------------------------ */
/* Demo-mode mirrors of the Supabase row shapes                        */

interface DemoLawyerRow {
  id: string;
  full_name: string;
  ghana_bar_number: string | null;
  photo_url: string | null;
  practice_areas: string[];
  firm: { name: string; is_international: boolean } | null;
  is_international: boolean;
  phone: string | null;
  email: string | null;
  region: string | null;
  district: string | null;
  location: string | null;
  year_called: number | null;
  created_at: string;
}

const isPublished = (l: LawyerListing): boolean =>
  l.verification === "verified" || l.verification === undefined;

const displayRegion = (l: LawyerListing): string => `${l.town}, ${l.region}`;

function demoLawyerRows(): DemoLawyerRow[] {
  const db = getDB();
  return db.lawyers
    .filter(isPublished)
    .filter((l) => !isDemoLawyer(l))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((l) => ({
      id: l.id,
      full_name: l.fullName,
      ghana_bar_number: l.ghanaBarNumber ?? null,
      photo_url: l.photoUrl ?? null,
      practice_areas: [...l.areas],
      firm: l.practice ? { name: l.practice, is_international: false } : null,
      is_international: false,
      phone: l.phone ?? null,
      email: l.email ?? null,
      region: displayRegion(l),
      district: null,
      location: displayRegion(l),
      year_called: l.calledYear ?? null,
      created_at: l.createdAt,
    }));
}

function demoLawyerRowMatches(row: DemoLawyerRow, filters: LawyerFilters): boolean {
  if (filters.search) {
    const needle = filters.search.toLowerCase();
    const haystack = `${row.full_name} ${row.ghana_bar_number ?? ""}`.toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  if (filters.specialization && !row.practice_areas.includes(filters.specialization)) {
    return false;
  }
  if (filters.location && row.location !== filters.location) return false;
  if (filters.is_international !== undefined && row.is_international !== filters.is_international) {
    return false;
  }
  return true;
}

interface DemoJudgeRow {
  id: string;
  full_name: string;
  title: string;
  photo_url: string | null;
  court_type: string;
  region: string | null;
  appointment_date: string | null;
  specializations: string[];
}

/** Demo judges derive from the seeded official profiles + their courts. */
function demoJudgeRows(): DemoJudgeRow[] {
  const db = getDB();
  return db.profiles
    .filter((p) => p.role === "judge")
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map((p) => {
      const court = db.courts.find((c) => c.id === p.courtId);
      const name = p.fullName.replace(/^Justice\s+/i, "");
      return {
        id: p.id,
        full_name: name,
        title: "Justice",
        photo_url: p.photoUrl ?? null,
        court_type: court?.type ?? "High Court",
        region: court?.region ?? null,
        appointment_date: p.createdAt ?? null,
        specializations: ["Civil claims"] as string[],
      };
    });
}

/* ------------------------------------------------------------------ */

export async function getLawyers(filters: LawyerFilters = {}) {
  const supabase = optionalSupabase();
  if (!supabase) {
    return demoLawyerRows().filter((row) => demoLawyerRowMatches(row, filters));
  }

  let query = supabase
    .from("lawyers")
    .select(`
      *,
      firm:law_firms(name, is_international)
    `)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (filters.search) {
    query = query.or(
      `ghana_bar_number.ilike.%${filters.search}%,full_name.ilike.%${filters.search}%`
    );
  }

  if (filters.specialization) {
    query = query.contains("practice_areas", [filters.specialization]);
  }

  if (filters.location) {
    query = query.eq("region", filters.location);
  }

  if (filters.is_international !== undefined) {
    query = query.eq("is_international", filters.is_international);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching lawyers:", error);
    return [];
  }

  return data || [];
}

export async function getJudges(filters: JudgeFilters = {}) {
  const supabase = optionalSupabase();
  if (!supabase) {
    return demoJudgeRows().filter((j) => {
      if (filters.search && !j.full_name.toLowerCase().includes(filters.search.toLowerCase())) return false;
      if (filters.court_type && j.court_type !== filters.court_type) return false;
      if (filters.region && j.region !== filters.region) return false;
      return true;
    });
  }

  let query = supabase
    .from("judges")
    .select("*")
    .eq("status", "active")
    .order("appointment_date", { ascending: false });

  if (filters.search) {
    query = query.ilike("full_name", `%${filters.search}%`);
  }

  if (filters.court_type) {
    query = query.eq("court_type", filters.court_type);
  }

  if (filters.region) {
    query = query.eq("region", filters.region);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching judges:", error);
    return [];
  }

  return data || [];
}

export async function getLawFirms(filters: LawFirmFilters = {}) {
  const supabase = optionalSupabase();
  if (!supabase) return []; // demo store does not carry a law-firm table

  let query = supabase
    .from("law_firms")
    .select(`
      *,
      lawyers:lawyers(count)
    `)
    .eq("status", "active")
    .order("name", { ascending: true });

  if (filters.search) {
    query = query.ilike("name", `%${filters.search}%`);
  }

  if (filters.is_international !== undefined) {
    query = query.eq("is_international", filters.is_international);
  }

  if (filters.country) {
    query = query.eq("country", filters.country);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching law firms:", error);
    return [];
  }

  return data || [];
}

export async function getSpecializations() {
  const supabase = optionalSupabase();
  if (!supabase) {
    return Array.from(
      new Set(demoLawyerRows().flatMap((row) => row.practice_areas)),
    ).sort();
  }

  const { data, error } = await supabase
    .from("lawyers")
    .select("practice_areas")
    .eq("status", "active");

  if (error || !data) return [];

  const allSpecializations = data.flatMap(
    (lawyer: { practice_areas?: string[] | null }) => lawyer.practice_areas || [],
  );
  return Array.from(new Set(allSpecializations)).sort();
}

export async function getLocations() {
  const supabase = optionalSupabase();
  if (!supabase) {
    return Array.from(
      new Set(
        demoLawyerRows()
          .map((row) => row.location)
          .filter((l): l is NonNullable<typeof l> => Boolean(l)),
      ),
    ).sort();
  }

  const { data, error } = await supabase
    .from("lawyers")
    .select("region")
    .eq("status", "active")
    .not("region", "is", null);

  if (error || !data) return [];

  const locations = data
    .map((lawyer: { region?: string | null }) => lawyer.region)
    .filter((l): l is NonNullable<typeof l> => Boolean(l));
  return Array.from(new Set(locations)).sort();
}

export async function getCourtTypes() {
  return [
    "Supreme Court",
    "Court of Appeal",
    "High Court",
    "Circuit Court",
    "District Court"
  ];
}

export async function getRegions(): Promise<Region[]> {
  return [
    "Greater Accra",
    "Ashanti",
    "Western",
    "Central",
    "Eastern",
    "Northern",
    "Upper East",
    "Upper West",
    "Volta",
    "Bono",
    "Bono East",
    "Ahafo",
    "Savannah",
    "North East",
    "Oti",
    "Western North"
  ];
}
