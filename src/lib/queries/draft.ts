import { serverSupabase } from "@/lib/supabase/server";

export interface DraftFilters {
  status?: string;
  document_type?: string;
  search?: string;
  case_id?: string;
}

export interface TemplateFilters {
  category?: string;
  court_type?: string;
  search?: string;
}

// Get document templates
export async function getDocumentTemplates(filters: TemplateFilters = {}) {
  const supabase = await serverSupabase();
  
  let query = supabase
    .from("document_templates")
    .select("*")
    .eq("status", "active")
    .eq("is_public", true)
    .order("name", { ascending: true });

  if (filters.category) {
    query = query.eq("category", filters.category);
  }

  if (filters.court_type) {
    query = query.eq("court_type", filters.court_type);
  }

  if (filters.search) {
    query = query.or(
      `name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`
    );
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching templates:", error);
    return [];
  }

  return data || [];
}

// Get single template by ID
export async function getTemplateById(id: string) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("document_templates")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching template:", error);
    return null;
  }

  return data;
}

// Get user drafts
export async function getUserDrafts(userId: string, filters: DraftFilters = {}) {
  const supabase = await serverSupabase();
  
  let query = supabase
    .from("user_drafts")
    .select(`
      *,
      template:document_templates(id, name, category),
      case:cases(id, case_number, title)
    `)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (filters.status) {
    query = query.eq("status", filters.status);
  }

  if (filters.document_type) {
    query = query.eq("document_type", filters.document_type);
  }

  if (filters.case_id) {
    query = query.eq("case_id", filters.case_id);
  }

  if (filters.search) {
    query = query.ilike("title", `%${filters.search}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching drafts:", error);
    return [];
  }

  return data || [];
}

// Get single draft by ID
export async function getDraftById(id: string) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("user_drafts")
    .select(`
      *,
      template:document_templates(id, name, category, variables),
      case:cases(id, case_number, title),
      collaborators:draft_collaborators(
        id,
        role,
        user:profiles(id, first_name, last_name, email)
      )
    `)
    .eq("id", id)
    .single();

  if (error) {
    console.error("Error fetching draft:", error);
    return null;
  }

  return data;
}

// Create a new draft
export async function createDraft(data: {
  user_id: string;
  template_id?: string;
  title: string;
  document_type: string;
  content: string;
  variables?: any;
  case_id?: string;
}) {
  const supabase = await serverSupabase();
  
  const { data: draft, error } = await supabase
    .from("user_drafts")
    .insert({
      user_id: data.user_id,
      template_id: data.template_id || null,
      title: data.title,
      document_type: data.document_type,
      content: data.content,
      variables: data.variables || {},
      case_id: data.case_id || null,
      status: "draft",
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating draft:", error);
    return null;
  }

  return draft;
}

// Update draft
export async function updateDraft(
  id: string,
  updates: {
    title?: string;
    content?: string;
    variables?: any;
    status?: string;
    metadata?: any;
  }
) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("user_drafts")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating draft:", error);
    return null;
  }

  return data;
}

// Delete draft
export async function deleteDraft(id: string) {
  const supabase = await serverSupabase();
  
  const { error } = await supabase
    .from("user_drafts")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting draft:", error);
    return false;
  }

  return true;
}

// Get draft versions
export async function getDraftVersions(draftId: string) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("draft_versions")
    .select(`
      *,
      creator:profiles(first_name, last_name)
    `)
    .eq("draft_id", draftId)
    .order("version", { ascending: false });

  if (error) {
    console.error("Error fetching draft versions:", error);
    return [];
  }

  return data || [];
}

// Log AI interaction
export async function logAIInteraction(data: {
  draft_id: string;
  user_id: string;
  interaction_type: string;
  prompt: string;
  response: string;
  content_before?: string;
  content_after?: string;
  metadata?: any;
}) {
  const supabase = await serverSupabase();
  
  const { data: interaction, error } = await supabase
    .from("draft_ai_interactions")
    .insert(data)
    .select()
    .single();

  if (error) {
    console.error("Error logging AI interaction:", error);
    return null;
  }

  return interaction;
}

// Get AI interactions for a draft
export async function getDraftAIInteractions(draftId: string) {
  const supabase = await serverSupabase();
  
  const { data, error } = await supabase
    .from("draft_ai_interactions")
    .select("*")
    .eq("draft_id", draftId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("Error fetching AI interactions:", error);
    return [];
  }

  return data || [];
}

// Update AI usage statistics
export async function updateAIUsageStats(
  userId: string,
  incrementData: {
    interaction_count?: number;
    tokens_used?: number;
    documents_generated?: number;
    suggestions_accepted?: number;
    suggestions_rejected?: number;
  }
) {
  const supabase = await serverSupabase();
  
  const today = new Date().toISOString().split('T')[0];
  
  // Try to get existing record
  const { data: existing } = await supabase
    .from("draft_ai_usage")
    .select("*")
    .eq("user_id", userId)
    .eq("date", today)
    .single();

  if (existing) {
    // Update existing record
    const updates: any = {};
    if (incrementData.interaction_count) {
      updates.interaction_count = existing.interaction_count + incrementData.interaction_count;
    }
    if (incrementData.tokens_used) {
      updates.tokens_used = existing.tokens_used + incrementData.tokens_used;
    }
    if (incrementData.documents_generated) {
      updates.documents_generated = existing.documents_generated + incrementData.documents_generated;
    }
    if (incrementData.suggestions_accepted) {
      updates.suggestions_accepted = existing.suggestions_accepted + incrementData.suggestions_accepted;
    }
    if (incrementData.suggestions_rejected) {
      updates.suggestions_rejected = existing.suggestions_rejected + incrementData.suggestions_rejected;
    }

    const { error } = await supabase
      .from("draft_ai_usage")
      .update(updates)
      .eq("id", existing.id);

    if (error) {
      console.error("Error updating AI usage stats:", error);
    }
  } else {
    // Insert new record
    const { error } = await supabase
      .from("draft_ai_usage")
      .insert({
        user_id: userId,
        date: today,
        ...incrementData,
      });

    if (error) {
      console.error("Error inserting AI usage stats:", error);
    }
  }
}

// Get template categories
export async function getTemplateCategories() {
  return [
    { value: "pleading", label: "Pleadings" },
    { value: "motion", label: "Motions" },
    { value: "affidavit", label: "Affidavits" },
    { value: "contract", label: "Contracts" },
    { value: "letter", label: "Letters" },
    { value: "appeal", label: "Appeals" },
    { value: "other", label: "Other" },
  ];
}

// Get court types
export async function getCourtTypesForDraft() {
  return [
    "Supreme Court",
    "Court of Appeal",
    "High Court",
    "Circuit Court",
    "District Court",
  ];
}
