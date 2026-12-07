/**
 * Wire types for the Laws.Africa Knowledge Bases API — the sanctioned
 * machine access to GhaLII content. The API is a preview and may change;
 * every field is treated as optional and validated in `toLegalSource`.
 */
export interface RetrievedPortion {
  content?: { text?: string };
  metadata?: {
    title?: string;
    work_frbr_uri?: string;
    expression_frbr_uri?: string;
    expression_date?: string;
    frbr_place?: string;
    frbr_country?: string;
    frbr_doctype?: string;
    frbr_subtype?: string;
    public_url?: string;
    portion_type?: string;
    portion_id?: string;
    portion_title?: string;
    portion_public_url?: string;
    neutral_citation?: string | null;
    blurb?: string | null;
    flynote?: string | null;
    repealed?: boolean | null;
    commenced?: boolean | null;
    principal?: boolean | null;
    court?: { name?: string; code?: string } | null;
  };
  score?: number;
}

export interface KnowledgeBaseSummary {
  code: string;
  name: string;
  description?: string;
}

export interface RetrieveFilters {
  principal?: boolean;
  repealed?: boolean;
  commenced?: boolean;
  frbr_place?: string;
  frbr_doctype?: string;
}
