import { serverSupabase } from "@/lib/supabase/server";

export interface VirtualServiceFilters {
  court_level?: string;
  specialization?: string;
  availability?: string;
}

// Get Virtual Judges
export async function getVirtualJudges(filters: VirtualServiceFilters = {}) {
  const supabase = await serverSupabase();
  
  let query = supabase
    .from("virtual_judges")
    .select("*")
    .eq("status", "active")
    .order("cases_handled", { ascending: false });

  if (filters.court_level) {
    query = query.eq("court_level", filters.court_level);
  }

  if (filters.availability) {
    query = query.eq("availability_status", filters.availability);
  }

  if (filters.specialization) {
    query = query.contains("specializations", [filters.specialization]);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching virtual judges:", error);
    return [];
  }

  return data || [];
}

// Get Virtual Lawyers
export async function getVirtualLawyers(filters: VirtualServiceFilters = {}) {
  const supabase = await serverSupabase();
  
  let query = supabase
    .from("virtual_lawyers")
    .select("*")
    .eq("status", "active")
    .order("success_rate", { ascending: false });

  if (filters.availability) {
    query = query.eq("availability_status", filters.availability);
  }

  if (filters.specialization) {
    query = query.contains("specializations", [filters.specialization]);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching virtual lawyers:", error);
    return [];
  }

  return data || [];
}

// Get Virtual Mediators
export async function getVirtualMediators(filters: VirtualServiceFilters = {}) {
  const supabase = await serverSupabase();
  
  let query = supabase
    .from("virtual_mediators")
    .select("*")
    .eq("status", "active")
    .order("settlement_rate", { ascending: false });

  if (filters.availability) {
    query = query.eq("availability_status", filters.availability);
  }

  if (filters.specialization) {
    query = query.contains("specializations", [filters.specialization]);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching virtual mediators:", error);
    return [];
  }

  return data || [];
}

// Get single virtual judge
export async function getVirtualJudgeById(id: string) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("virtual_judges")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching virtual judge:", error);
    return null;
  }

  return data;
}

// Get single virtual lawyer
export async function getVirtualLawyerById(id: string) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("virtual_lawyers")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching virtual lawyer:", error);
    return null;
  }

  return data;
}

// Get single virtual mediator
export async function getVirtualMediatorById(id: string) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("virtual_mediators")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching virtual mediator:", error);
    return null;
  }

  return data;
}

// Get user consultations
export async function getUserConsultations(userId: string, filters: any = {}) {
  const supabase = await serverSupabase();
  
  let query = supabase
    .from("virtual_consultations")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.service_type) {
    query = query.eq("service_type", filters.service_type);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching consultations:", error);
    return [];
  }

  return data || [];
}

// Create consultation
export async function createConsultation(data: {
  user_id: string;
  service_type: string;
  service_provider_id: string;
  title: string;
  description?: string;
  consultation_type: string;
  case_id?: string;
  priority?: string;
}) {
  const supabase = await serverSupabase();
  
  const { data: consultation, error } = await supabase
    .from("virtual_consultations")
    .insert({
      user_id: data.user_id,
      service_type: data.service_type,
      service_provider_id: data.service_provider_id,
      title: data.title,
      description: data.description || null,
      consultation_type: data.consultation_type,
      case_id: data.case_id || null,
      priority: data.priority || "normal",
      status: "pending",
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating consultation:", error);
    return null;
  }

  return consultation;
}

// Get consultation messages
export async function getConsultationMessages(consultationId: string) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("consultation_messages")
    .select("*")
    .eq("consultation_id", consultationId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Error fetching messages:", error);
    return [];
  }

  return data || [];
}

// Add consultation message
export async function addConsultationMessage(data: {
  consultation_id: string;
  sender_type: "user" | "ai";
  sender_id?: string;
  message: string;
  message_type?: string;
  metadata?: any;
}) {
  const supabase = await serverSupabase();
  
  const { data: message, error } = await supabase
    .from("consultation_messages")
    .insert({
      consultation_id: data.consultation_id,
      sender_type: data.sender_type,
      sender_id: data.sender_id || null,
      message: data.message,
      message_type: data.message_type || "text",
      metadata: data.metadata || {},
    })
    .select()
    .single();

  if (error) {
    console.error("Error adding message:", error);
    return null;
  }

  return message;
}

// Get consultation by ID
export async function getConsultationById(id: string) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("virtual_consultations")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching consultation:", error);
    return null;
  }

  return data;
}

// Update consultation status
export async function updateConsultationStatus(
  id: string,
  status: string,
  updates?: any
) {
  const supabase = await serverSupabase();
  
  const updateData: any = { status };
  
  if (status === "in_progress" && !updates?.started_at) {
    updateData.started_at = new Date().toISOString();
  }
  
  if (status === "completed" && !updates?.completed_at) {
    updateData.completed_at = new Date().toISOString();
  }
  
  if (updates) {
    Object.assign(updateData, updates);
  }

  const { data, error } = await supabase
    .from("virtual_consultations")
    .update(updateData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating consultation:", error);
    return null;
  }

  return data;
}

// Get consultation types
export function getConsultationTypes() {
  return [
    { value: "legal_advice", label: "Legal Advice" },
    { value: "case_review", label: "Case Review" },
    { value: "mediation", label: "Mediation" },
    { value: "opinion", label: "Legal Opinion" },
    { value: "document_review", label: "Document Review" },
    { value: "strategy", label: "Case Strategy" },
  ];
}

// Get court levels
export function getCourtLevels() {
  return [
    "Supreme Court",
    "Court of Appeal",
    "High Court",
  ];
}

// Get common specializations
export function getSpecializations() {
  return [
    "Constitutional Law",
    "Criminal Law",
    "Civil Procedure",
    "Commercial Law",
    "Land Law",
    "Family Law",
    "Labour Law",
    "Tax Law",
    "Human Rights",
    "Administrative Law",
    "Corporate Law",
    "Banking Law",
    "Property Law",
    "Contract Law",
    "Tort Law",
  ].sort();
}
