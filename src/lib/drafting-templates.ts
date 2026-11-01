/**
 * Drafting workspace templates (§8).
 *
 * IMPORTANT: these are DEMO drafting aids for the prototype. They are NOT
 * official court forms. Real practice directions and approved form
 * content must come from the Judicial Service of Ghana / the Rules of
 * Court Committee before production use. Every rendered draft therefore
 * carries a provenance disclaimer.
 */

export interface TemplateField {
  id: string;
  label: string;
  hint?: string;
  required: boolean;
  multiline?: boolean;
  /** Default example value shown until the user types theirs. */
  placeholder?: string;
}

export interface DraftTemplate {
  id: string;
  title: string;
  description: string;
  fields: TemplateField[];
}

export const DRAFTING_DISCLAIMER =
  "Drafting aid produced in the eJustice Ghana prototype using an internal template. NOT an official court form — check current requirements with the court registry before filing.";

export const DRAFT_TEMPLATES: DraftTemplate[] = [
  {
    id: "letter-of-demand",
    title: "Letter of demand — debt recovery (demo template)",
    description:
      "A formal demand letter asking the debtor to settle an outstanding amount before a civil filing is considered.",
    fields: [
      { id: "senderName", label: "Claimant name", required: true, placeholder: "e.g. Brightline Supplies Ltd (demo)" },
      { id: "senderAddress", label: "Claimant address", required: true, placeholder: "e.g. 44 Spintex Road, Accra" },
      { id: "debtorName", label: "Debtor name", required: true, placeholder: "e.g. Kofi Boateng (demo)" },
      { id: "debtorAddress", label: "Debtor address", required: true, placeholder: "Debtor's last known address" },
      { id: "date", label: "Date", required: true, placeholder: "e.g. 1 November 2026" },
      { id: "amount", label: "Amount owed (GH₵)", required: true, placeholder: "e.g. 18,500.00" },
      {
        id: "details",
        label: "How the debt arose",
        required: true,
        multiline: true,
        placeholder: "Invoice numbers, dates, goods or services supplied, payment terms…",
      },
      { id: "deadline", label: "Payment deadline", required: true, placeholder: "e.g. 14 days from the date of this letter" },
    ],
  },
  {
    id: "claim-statement",
    title: "Statement of claim — skeleton (demo template)",
    description:
      "A plain-language first draft of the claim statement: the parties, what happened, the amount claimed and the relief sought.",
    fields: [
      { id: "claimantName", label: "Claimant name", required: true, placeholder: "Claimant full name" },
      { id: "defendantName", label: "Defendant name", required: true, placeholder: "Defendant full name" },
      { id: "courtName", label: "Court", required: true, placeholder: "e.g. High Court, Accra (demo)" },
      { id: "caseTitle", label: "Case title", required: true, placeholder: "e.g. Recovery of outstanding invoice (demo)" },
      { id: "amount", label: "Amount claimed (GH₵)", required: true, placeholder: "e.g. 18,500.00" },
      {
        id: "facts",
        label: "Facts (what happened, in order)",
        required: true,
        multiline: true,
        placeholder: "1. … 2. … 3. …",
      },
      {
        id: "relief",
        label: "Relief sought",
        required: true,
        multiline: true,
        placeholder: "e.g. Payment of the debt, interest, and costs.",
      },
    ],
  },
  {
    id: "affidavit",
    title: "Sworn statement (affidavit) — skeleton (demo template)",
    description:
      "A first draft of a sworn factual statement: what the deponent personally knows, listed numbered facts.",
    fields: [
      { id: "deponentName", label: "Deponent name", required: true, placeholder: "Full name of the person swearing" },
      { id: "deponentAddress", label: "Deponent address", required: true, placeholder: "Residential or business address" },
      { id: "courtName", label: "Court", required: true, placeholder: "e.g. High Court, Kumasi (demo)" },
      { id: "caseTitle", label: "Related matter", required: true, placeholder: "e.g. EJ-2026-000001 (demo)" },
      {
        id: "facts",
        label: "Facts I can prove (numbered)",
        required: true,
        multiline: true,
        placeholder: "1. I am the …  2. On 3 June 2026 I …  3. I attach …",
      },
    ],
  },
];

export function getDraftTemplate(id: string): DraftTemplate | undefined {
  return DRAFT_TEMPLATES.find((t) => t.id === id);
}

/** Render the final draft text for a template. Missing required fields are
 * rendered as [TO COMPLETE: label] markers so nothing is silently
 * omitted — the author must not ship half-finished drafts unnoticed.
 */
export function renderDraftText(templateId: string, values: Record<string, string>): string | null {
  const t = getDraftTemplate(templateId);
  if (!t) return null;
  const fill = (fieldId: string, label: string): string => {
    const v = values[fieldId]?.trim();
    return v && v.length > 0 ? v : `[TO COMPLETE: ${label}]`;
  };

  switch (t.id) {
    case "letter-of-demand": {
      return [
        "LETTER OF DEMAND (DEMO TEMPLATE — NOT AN OFFICIAL COURT FORM)",
        "",
        fill("date", "Date"),
        "",
        `To: ${fill("debtorName", "Debtor name")}`,
        fill("debtorAddress", "Debtor address"),
        "",
        `Dear ${fill("debtorName", "Debtor name")},`,
        "",
        `DEMAND FOR PAYMENT OF GH₵ ${fill("amount", "Amount owed")}`,
        "",
        `We write on behalf of our client, ${fill("senderName", "Claimant name")} (${fill("senderAddress", "Claimant address")}), and demand payment of GH₵ ${fill("amount", "Amount owed")}.`,
        "",
        "Particulars of the debt:",
        fill("details", "How the debt arose"),
        "",
        `Unless we receive payment of GH₵ ${fill("amount", "Amount owed")} within ${fill("deadline", "Payment deadline")}, our client reserves the right to commence a civil action against you without further notice, and to claim interest and costs.`,
        "",
        "Yours faithfully,",
        fill("senderName", "Claimant name"),
        "",
        DRAFTING_DISCLAIMER,
      ]
        .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
        .join("\n");
    }
    case "claim-statement": {
      return [
        "STATEMENT OF CLAIM (SKELETON — DEMO TEMPLATE, NOT AN OFFICIAL COURT FORM)",
        "",
        `IN THE ${fill("courtName", "Court").toUpperCase()}`,
        "",
        `CLAIMANT: ${fill("claimantName", "Claimant name")}`,
        `DEFENDANT: ${fill("defendantName", "Defendant name")}`,
        `CASE TITLE: ${fill("caseTitle", "Case title")}`,
        `AMOUNT CLAIMED: GH₵ ${fill("amount", "Amount claimed")}`,
        "",
        "FACTS",
        fill("facts", "Facts"),
        "",
        "RELIEF SOUGHT",
        fill("relief", "Relief sought"),
        "",
        DRAFTING_DISCLAIMER,
      ]
        .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
        .join("\n");
    }
    case "affidavit": {
      return [
        "SWORN STATEMENT (SKELETON — DEMO TEMPLATE, NOT AN OFFICIAL COURT FORM)",
        "",
        `IN THE ${fill("courtName", "Court").toUpperCase()}`,
        `MATTER: ${fill("caseTitle", "Related matter")}`,
        "",
        `I, ${fill("deponentName", "Deponent name")} of ${fill("deponentAddress", "Deponent address")}, state on oath as follows:`,
        "",
        fill("facts", "Facts"),
        "",
        "I make this statement conscientiously believing its contents to be true.",
        "",
        DRAFTING_DISCLAIMER,
      ]
        .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
        .join("\n");
    }
    default:
      return null;
  }
}

/** Required-field validation for saving a draft (owner may save complete
 *  or drafted-partial work, but values must respect field labels). */
export function draftValuesCompleteTemplate(
  templateId: string,
  values: Record<string, string>,
): { ok: boolean; missing: string[] } {
  const t = getDraftTemplate(templateId);
  if (!t) return { ok: false, missing: ["Unknown template"] };
  const missing = t.fields
    .filter((f) => f.required && !(values[f.id]?.trim() ?? "").length)
    .map((f) => f.label);
  return { ok: missing.length === 0, missing };
}
