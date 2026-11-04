import { serverSupabase } from "@/lib/supabase/server";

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
  const supabase = await serverSupabase();
  
  let query = supabase
    .from("lawyers")
    .select(`
      *,
      profile:profiles(first_name, last_name, email),
      firm:law_firms(name, is_international)
    `)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (filters.search) {
    query = query.or(
      `ghana_bar_number.ilike.%${filters.search}%,profile.first_name.ilike.%${filters.search}%,profile.last_name.ilike.%${filters.search}%`
    );
  }

  if (filters.specialization) {
    query = query.contains("specializations", [filters.specialization]);
  }

  if (filters.location) {
    query = query.eq("location", filters.location);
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
  const supabase = await serverSupabase();
  
  let query = supabase
    .from("judges")
    .select(`
      *,
      profile:profiles(first_name, last_name),
      court:courts(name, type, region)
    `)
    .eq("status", "active")
    .order("seniority_level", { ascending: true });

  if (filters.search) {
    query = query.or(
      `profile.first_name.ilike.%${filters.search}%,profile.last_name.ilike.%${filters.search}%`
    );
  }

  if (filters.court_type) {
    query = query.eq("court_type", filters.court_type);
  }

  if (filters.region) {
    query = query.eq("court.region", filters.region);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching judges:", error);
    return [];
  }

  return data || [];
}

export async function getLawFirms(filters: LawFirmFilters = {}) {
  const supabase = await serverSupabase();
  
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
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("lawyers")
    .select("specializations")
    .eq("status", "active");

  if (error || !data) return [];

  const allSpecializations = data.flatMap((lawyer: any) => lawyer.specializations || []);
  return Array.from(new Set(allSpecializations)).sort();
}

export async function getLocations() {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("lawyers")
    .select("location")
    .eq("status", "active")
    .not("location", "is", null);

  if (error || !data) return [];

  const locations = data.map((lawyer: any) => lawyer.location);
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
