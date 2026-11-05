import { createClient } from "@supabase/supabase-js";

/**
 * Public directory read helpers.
 *
 * Supabase is an optional system of record: when the organisation has not
 * supplied credentials yet, every query degrades to an empty result so the
 * public pages render their usual empty states (never a 500) — mirroring
 * how the live-news feed falls back to demo placeholders.
 */

/** Returns a server Supabase client, or null when credentials are missing
 *  or still the .env.example placeholders (not a real HTTP URL). */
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

export async function getLawyers(filters: LawyerFilters = {}) {
  const supabase = optionalSupabase();
  if (!supabase) return [];
  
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
  if (!supabase) return [];
  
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
  const supabase = await optionalSupabase();
  if (!supabase) return [];
  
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
  if (!supabase) return [];
  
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
  if (!supabase) return [];
  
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

export async function getRegions() {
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
