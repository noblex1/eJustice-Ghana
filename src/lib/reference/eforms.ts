import eformsJson from "@/data/judicial-eforms.json";

/**
 * Official Judicial Service of Ghana e-forms — every form linked on the
 * Judicial Service E-Forms page, captured with its direct PDF download URL.
 */

export interface JudicialEform {
  title: string;
  category: string;
  topic: string;
  court: string;
  filename: string;
  url: string;
}

export interface EformCategory {
  id: string;
  label: string;
  description: string;
}

interface EformsData {
  source: {
    title: string;
    publisher: string;
    url: string;
    downloadBase: string;
    captured: string;
    note: string;
  };
  categories: EformCategory[];
  meta: { formsTotal: number };
  forms: JudicialEform[];
}

const data = eformsJson as unknown as EformsData;

export function eformsSource() {
  return data.source;
}

export function eformCategories(): EformCategory[] {
  return data.categories;
}

export function eformsTotal(): number {
  return data.forms.length;
}

export function eformCategoryLabel(id: string): string {
  return data.categories.find((c) => c.id === id)?.label ?? id;
}

/** Distinct topics in dataset order (Domestic Violence first). */
export function eformTopics(category?: string): string[] {
  const seen: string[] = [];
  for (const f of data.forms) {
    if (category && f.category !== category) continue;
    if (!seen.includes(f.topic)) seen.push(f.topic);
  }
  return seen;
}

export function listEforms(
  filters: { category?: string; q?: string } = {},
): JudicialEform[] {
  const { category, q } = filters;
  const needle = q?.trim().toLowerCase();
  return data.forms.filter((f) => {
    if (category && f.category !== category) return false;
    if (!needle) return true;
    return [f.title, f.topic, f.category, f.filename, f.court]
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });
}
