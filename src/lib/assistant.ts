/**
 * eJustice Ghana AI assistant engine.
 *
 * Provider chain: DeepSeek first, then OpenAI, then Anthropic — without
 * any key the assistant falls back to a local, deterministic intent
 * engine built from the live service configuration. Every LLM reply is
 * optionally grounded in Ghanaian legal material (legislation + judgments)
 * retrieved through the Laws.Africa knowledge base — the sanctioned API
 * access to GhaLII content. All paths obey the same strict guardrails:
 * general information and clearly-labelled drafts only — never legal
 * advice, never a decision.
 */
import "server-only";
import { getCaseType, getServiceConfig, listCaseTypes } from "@/lib/queries/services";
import { formatGhs } from "@/lib/constants";
import {
  callDeepSeek,
  deepseekConfigured,
  streamDeepSeek,
  type ChatMessage,
} from "@/lib/ai/deepseek";
import { legalResearchConfigured, retrieveLegalContext } from "@/lib/ai/law-sources";
import {
  buildResearchContext,
  needsLegalResearch,
  sourceChips,
  type LegalSource,
} from "@/lib/ai/legal-research";
import {
  MAX_STREAM_CHARS,
  chunkForTyping,
  type AssistantStreamEvent,
  type SourceChip,
} from "@/lib/ai/chat-protocol";

export type AssistantSourceChip = SourceChip;

export interface AssistantReply {
  reply: string;
  kind: "info" | "draft" | "clarify" | "error";
  suggestions?: string[];
  /** Cited legal sources (GhaLII via Laws.Africa) when any were used. */
  sources?: AssistantSourceChip[];
}

export interface AssistantHistoryItem {
  role: "user" | "assistant";
  content: string;
}

export const ASSISTANT_DISCLAIMER =
  "This is AI-generated general information / a draft — not legal advice from a qualified lawyer.";

const DEFAULT_SUGGESTIONS = [
  "What does it cost to file a case?",
  "How do I file a case online?",
  "Find a lawyer",
  "Draft a statement of claim",
];

/** Extra prompts shown when the research grounding is configured. */
const RESEARCH_SUGGESTIONS = [
  "What does Ghana's Rent Act say about notices to quit?",
  "How long do I have to sue for a debt in Ghana?",
];

function suggestionsForConfig(): string[] {
  return deepseekConfigured() ||
    process.env.OPENAI_API_KEY ||
    process.env.ANTHROPIC_API_KEY
    ? [
        ...DEFAULT_SUGGESTIONS,
        ...RESEARCH_SUGGESTIONS.slice(0, legalResearchConfigured() ? 2 : 0),
      ]
    : DEFAULT_SUGGESTIONS;
}

const SYSTEM_PROMPT = `You are the eJustice Ghana assistant on the eJustice Ghana website.

STRICT RULES (never break these):
- You are NOT a lawyer and must never claim to be one. Never give definitive legal advice and never issue decisions or rulings.
- Give general legal INFORMATION about Ghana's courts, law and processes only.
- When the user asks you to draft a document (Statement of Claim, Statement of Defence, legal letters, tenancy demand letters, employment letters), produce a clearly-labelled DRAFT with [PLACEHOLDER] markers for anything unknown, starting with the header "DRAFT — for review by a qualified lawyer".
- When LEGAL RESEARCH CONTEXT is provided below, use it as your authority: cite what you use inline and list the source URLs under a final "Sources:" heading. Never invent cases, statutes or section numbers. If the context does not cover the question, say so plainly and recommend verifying on ghalii.org.
- ALWAYS end every reply with exactly this line: "This is AI-generated general information / a draft — not legal advice from a qualified lawyer."
- If a question needs a case-specific decision, recommend requesting legal assistance or messaging the eJustice Ghana staff through the platform.
- Keep answers concise, warm and professional. Use short paragraphs or simple numbered lists.
- Format for a narrow chat panel: no Markdown tables, no columns, no long horizontal rules. Use **bold** sparingly for key terms, numbered steps for processes, and short bullet points. Link the GhaLII source URLs plainly.
- Start with the answer itself — no preamble like "Certainly!" or "Great question".

WHAT eJustice Ghana IS (describe it accurately when asked):
- Online case filing assistance: clients apply online, eJustice Ghana staff file the documents at the court on the client's behalf.
- Fees for filing = the statutory court fee + a separate eJustice Ghana service charge (per case type, listed below).
- Clients track their application online and can message staff in the portal.
- Public hearing schedules published from court registries; find-a-lawyer directory; paid featured lawyer listings; legal assistance requests matched by staff; AI drafting help.
- Public legal reference tools on the site: the statutory court fee schedule and writ-fee calculator under C.I. 86 (Civil Proceedings (Fees and Allowances) (Amendment) Rules, 2014, in force 26 February 2015) at /resources/fees; official Judicial Service e-forms (Domestic Violence L.I. 2237 and High Court forms) at /resources/e-forms; the national court directory at /courts; and Judicial Service regional court codes at /courts/codes.
- Court sitting notices: when a court will not sit, a notice is published on the Public hearings page and affected parties/counsel receive email and in-app notices (Judicial Secretary circular JS/2026/012); automatic hearing reminders are sent the day before. A no-sitting notice takes precedence over any listed hearing.
- Verification: Ghana Bar Association Lawyer Locator (locator.ghanabar.org) for a lawyer's standing; Judicial Service Judges and Magistrates list and GhaLII Judges index (ghalii.org/judges/) for judges. A directory listing on this site is not proof of standing.

LIVE SERVICE CONTEXT (use these real figures):
{CONTEXT}`;

/* ------------------------------------------------------------------ */
/* Provider calls                                                      */

async function serviceContext(): Promise<string> {
  const types = await listCaseTypes(true);
  const config = await getServiceConfig();
  const lines: string[] = [];
  for (const t of types) {
    lines.push(
      `- ${t.name} (${t.applicableCourt}): statutory court fee ${formatGhs(t.statutoryFee)} + service charge ${formatGhs(t.serviceCharge)}. Required documents: ${t.requiredDocuments.join(", ")}.`,
    );
  }
  lines.push(
    `- Legal assistance facilitation service charge: ${formatGhs(config.assistanceServiceCharge)}.`,
    `- Featured lawyer listing: ${formatGhs(config.featuredLawyerPrice)} for ${config.featuredDurationDays} days.`,
  );
  lines.push(
    "- FAQ: Can the platform file criminal cases? No — the MVP covers civil service requests.",
    "- FAQ: Does eJustice Ghana decide cases? No — only courts decide cases; the platform files documents and keeps clients informed.",
    "- FAQ: Where are hearings listed? On the Public hearings page, from court registries, with the source and last-updated date shown.",
    "- FAQ: Where can I check statutory court fees? The /resources/fees page reproduces the C.I. 86 schedule (District, Circuit & High Court, Commercial Division, Court of Appeal, Supreme Court, witness allowances) and includes a writ-of-summons fee calculator.",
    "- FAQ: Where can I download official court forms? The /resources/e-forms page links to all 37 Judicial Service of Ghana e-forms (7 Domestic Violence L.I. 2237 forms and 30 High Court forms).",
    "- FAQ: Where can I find a court registry's email or a regional court code? /courts lists all registries across 16 regions with official @jsg.gov.gh emails; /courts/codes lists the 170 court codes published for six regions.",
    "- FAQ: How do I verify a lawyer's standing? Use the Ghana Bar Association's official Lawyer Locator at locator.ghanabar.org/lawyers; an eJustice directory listing is not proof of standing.",
  );
  return lines.join("\n");
}

/**
 * Shared RAG step: retrieves Ghanaian legal material for the question
 * (only when the question needs it) and assembles the final system
 * prompt + chat messages for whichever provider answers.
 */
async function buildLlmMessages(
  question: string,
  history: AssistantHistoryItem[],
): Promise<{ messages: ChatMessage[]; sources: LegalSource[] }> {
  const [service, sources] = await Promise.all([
    serviceContext(),
    retrieveLegalContext(question),
  ]);
  const research = buildResearchContext(sources);
  const system = research
    ? `${SYSTEM_PROMPT.replace("{CONTEXT}", service)}\n\n${research}`
    : SYSTEM_PROMPT.replace("{CONTEXT}", service);
  const messages: ChatMessage[] = [
    { role: "system", content: system },
    ...history.slice(-10).map((h) => ({ role: h.role, content: h.content })),
    { role: "user", content: question },
  ];
  return { messages, sources };
}

function llmReply(text: string, sources: LegalSource[]): AssistantReply {
  return {
    reply: text,
    kind: "info",
    suggestions: suggestionsForConfig(),
    sources: sourceChips(sources),
  };
}

/** DeepSeek (OpenAI-compatible chat completions) — preferred provider. */
async function answerWithDeepSeek(
  question: string,
  history: AssistantHistoryItem[],
): Promise<AssistantReply> {
  const { messages, sources } = await buildLlmMessages(question, history);
  const reply = await callDeepSeek(messages, { maxTokens: 1800 });
  return llmReply(reply, sources);
}

async function callOpenAI(
  question: string,
  history: AssistantHistoryItem[],
): Promise<AssistantReply> {
  const { messages, sources } = await buildLlmMessages(question, history);
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      max_completion_tokens: 900,
      messages,
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`OpenAI responded ${res.status}`);
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error("OpenAI returned an empty reply");
  return llmReply(reply, sources);
}

async function callAnthropic(
  question: string,
  history: AssistantHistoryItem[],
): Promise<AssistantReply> {
  const { messages, sources } = await buildLlmMessages(question, history);
  const system = messages[0]!.content;
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY ?? "",
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-3-5-haiku-latest",
      max_tokens: 900,
      system,
      messages: messages.slice(1),
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Anthropic responded ${res.status}`);
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  const reply = data.content
    ?.filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join("\n")
    .trim();
  if (!reply) throw new Error("Anthropic returned an empty reply");
  return llmReply(reply, sources);
}

/* ------------------------------------------------------------------ */
/* Local fallback engine                                               */

const RE = {
  draft:
    /\b(draft|write|prepare|draw up|statement of claim|statement of defence|statement of defense|demand letter|letter of demand|tenancy notice|notice to quit|employment letter|legal letter)\b/i,
  cost: /\b(cost|fee|fees|charge|charges|price|prices|how much|expensive)\b/i,
  file: /\b(file|filing|start a case|begin a case|apply|application|how do i (start|begin|sue)|process|steps)\b/i,
  hearing:
    /\b(hearing|hearings|court date|court dates|schedule|adjourn|case management|mention|court (will not sit|not sit)|cause list|sitting)\b/i,
  lawyer:
    /\b(lawyer|attorney|barrister|counsel|represent me|legal practitioner|ghana bar|bar association|good standing|verify a lawyer)\b/i,
  assistance: /\b(assistance|legal help|help with (a|my)|advice on)\b/i,
  contact: /\b(contact|speak|talk|message|support|staff|reach)\b/i,
  courts:
    /\b(court system|court structure|types of court|supreme court|court of appeal|high court|circuit court|district court|court code|court codes|court directory|registry|e-?forms?|judicial service|c\.?i\.?\s*86)\b/i,
  greeting: /^(hi|hello|good\s+(morning|afternoon|evening)|hey|please)\b/i,
  track: /\b(track|status|progress|check (my|the))\b/i,
} as const;

const DISCLAIMER_LINE = `\n\n${ASSISTANT_DISCLAIMER}`;

function fill(value: string | undefined, label: string): string {
  const v = value?.trim();
  return v && v.length > 0 ? v : `[TO COMPLETE: ${label}]`;
}

async function feeTable(): Promise<string> {
  const types = await listCaseTypes(true);
  const config = await getServiceConfig();
  const rows = types
    .map(
      (t) =>
        `• ${t.name} — statutory court fee ${formatGhs(t.statutoryFee)} + eJustice Ghana service charge ${formatGhs(t.serviceCharge)} (${t.applicableCourt})`,
    )
    .join("\n");
  return `${rows}\n• Legal assistance facilitation — service charge ${formatGhs(config.assistanceServiceCharge)}\n• Featured lawyer listing — ${formatGhs(config.featuredLawyerPrice)} for ${config.featuredDurationDays} days`;
}

async function costReply(): Promise<AssistantReply> {
  return {
    reply: `Here is the current eJustice Ghana fee structure — every filing fee is the statutory court fee set from the official schedule, plus a separate service charge for the work our staff do for you:\n\n${await feeTable()}\n\nStatutory civil court fees are set by the Civil Proceedings (Fees and Allowances) (Amendment) Rules, 2014 (C.I. 86), in force from 26 February 2015. The full searchable schedule for every court level — District Court, Circuit/High Court, Commercial Division, Court of Appeal, Supreme Court and witness allowances — plus a writ-of-summons fee calculator is on the Court Fees & Allowances page at /resources/fees. The published schedule has a few typographical quirks (for example overlapping Commercial Division bands), so confirm the fee with the registry before paying.\n\nYou always see the full breakdown before you pay, and the statutory fee goes to the court while the service charge covers preparation, filing at the court registry and updates. To see the live amounts, start a case application and the fees are shown before confirmation.${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: [
      "How do I file a case online?",
      "Draft a statement of claim",
      "Find a lawyer",
    ],
  };
}

function filingReply(): AssistantReply {
  return {
    reply: `Filing through eJustice Ghana works in six steps:\n\n1. Create your free account and sign in to the portal.\n2. Choose a case type and complete the online application — describe what happened and upload the required documents.\n3. See the full fee breakdown (statutory court fee + our service charge) and pay through the PayBay checkout.\n4. Our staff review the application and, if anything is missing, ask you for the extra information right in the portal.\n5. Staff file the documents at the court registry on your behalf and upload the acknowledgement to your case.\n6. You track every stage online, receive notifications, and can message the staff handling your file at any time.\n\nThe court itself reviews and accepts the filing — eJustice Ghana never decides cases.${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: [
      "What does it cost to file a case?",
      "Track my application",
      "Message the staff",
    ],
  };
}

function hearingsReply(): AssistantReply {
  return {
    reply: `Hearing information is on the Public hearings page, in three parts:\n\n1. Court sitting notices — if a court will not sit (for example because of a judicial conference, emergency or staffing), a notice is published there and affected parties and counsel receive an immediate email and in-app notification (Judicial Secretary circular JS/2026/012). Automatic reminders are also sent the day before a hearing.\n2. Hearing schedules published by eJustice Ghana staff — these come straight from court registries, and each entry shows the court, location, date and time, hearing type, the case reference or parties where applicable, and when the schedule was last updated. Published lists follow the same public-access principles as other court services: they are free to check, published by the court, displayed at the court building, and can change — always check the latest list before travelling.\n3. Hearings in cases filed through the platform that a registrar has explicitly approved for publication.\n\nA "court will not sit" notice takes precedence over any hearing listed for that court on that date. If your matter is not listed, contact the court registry directly — registry emails are in the Court Directory at /courts. If you are a party to a case, your full hearing schedule is in the secure portal.${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: [
      "How do I track my case?",
      "What does it cost to file a case?",
      "Message the staff",
    ],
  };
}

function lawyerReply(): AssistantReply {
  return {
    reply: `You can find a lawyer on the Lawyers directory page:\n\n1. Search by name or Ghana Bar number, or filter by specialization, location and domestic/international practice.\n2. Each listing shows the practitioner's firm, practice areas, region and contact details.\n3. Featured listings are promoted placements — they are paid positions and are labelled as such.\n4. Use the "Message" button on a featured listing to start a private enquiry with that lawyer through the platform.\n\nA listing on eJustice Ghana is not proof of a current practising certificate or good standing. To verify a lawyer, use the Ghana Bar Association's official free Lawyer Locator at locator.ghanabar.org/lawyers (searchable by name, region, practice area and gender), or browse chambers at locator.ghanabar.org/chambers. For judges, the Judicial Service Judges and Magistrates list and GhaLII's Judges index (ghalii.org/judges/) are the authoritative references.\n\nIf you are not sure which lawyer you need, submit a legal assistance request instead and our staff will propose a suitable practitioner for a small facilitation charge.${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: [
      "Request legal assistance",
      "Find a lawyer",
      "What does assistance cost?",
    ],
  };
}

async function assistanceReply(): Promise<AssistantReply> {
  const config = await getServiceConfig();
  return {
    reply: `The legal assistance service works like this:\n\n1. Submit a request in the portal describing your matter, the area of practice and your region.\n2. Staff review it and may propose a lawyer from the directory — you see the proposal before anything is confirmed.\n3. Pay the facilitation service charge (currently ${formatGhs(config.assistanceServiceCharge)}) and the engagement proceeds with the proposed lawyer.\n4. You can message staff about the request at any time.\n\nFor anything urgent, mark the request as urgent when submitting.${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: [
      "Find a lawyer",
      "How do I file a case online?",
      "Draft a tenancy demand letter",
    ],
  };
}

function contactReply(): AssistantReply {
  return {
    reply: `You can reach the eJustice Ghana team without any phone call:\n\n• Messages: open Portal → Messages → "New enquiry" to send the service desk a direct message — you will be notified when staff reply.\n• Case applications: use the "Message" thread attached to each application so staff see the context immediately.\n• AI assistant: ask me general questions here any time.\n\nStaff reply during working hours, and every exchange stays in your portal message history.${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: [
      "How do I file a case online?",
      "What does it cost to file a case?",
      "Request legal assistance",
    ],
  };
}

function courtsReply(): AssistantReply {
  return {
    reply: `Ghana's court structure, from the bottom up:\n\n• District Court — smallest civil claims and minor matters; jurisdictional limits set by statute (some registries display the name "Magistrate Court").\n• Circuit Court — larger civil claims and some criminal matters.\n• High Court — unlimited original jurisdiction in civil and criminal matters; sits in regional capitals, with divisions such as Commercial and Land.\n• Court of Appeal — hears appeals from the High Court and Circuit Court.\n• Supreme Court — the highest court; final appeals and constitutional questions.\n\nUseful official references on eJustice Ghana:\n• Court Directory (/courts) — registries across all 16 regions with locations and official @jsg.gov.gh email addresses.\n• Regional Court Codes (/courts/codes) — numeric court codes published by the Judicial Service for Central, Western, Western North, Brong Ahafo, Greater Accra and Ashanti (some codes are repeated in the published table; confirm with the registry).\n• Court Fees & Allowances (/resources/fees) — the C.I. 86 fee schedule for each court level, with a writ-fee calculator.\n• Judicial Service E-Forms (/resources/e-forms) — official High Court and Domestic Violence (L.I. 2237) forms.\n\nEach case type on the platform states the court it is normally filed in (for example, debt recovery may go to the High Court or District Court depending on the value). Staff confirm the right court during processing.${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: [
      "What does it cost to file a case?",
      "How do I file a case online?",
      "Find a lawyer",
    ],
  };
}

function trackReply(): AssistantReply {
  return {
    reply: `Everything you have with eJustice Ghana is tracked in the portal:\n\n• Case applications — each application shows its stage (submitted, under review, processing, submitted to court, completed) with a timeline of visible events.\n• Legal assistance requests — stage tracking from submission to being matched with a lawyer.\n• Cases already before a court — full case timeline, hearings and documents.\n• Messages — conversations with staff or lawyers.\n\nYou also receive a notification whenever something on your matters changes.${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: [
      "How do I file a case online?",
      "Message the staff",
      "What does it cost to file a case?",
    ],
  };
}

function greetingReply(): AssistantReply {
  return {
    reply: `Hello, and welcome to eJustice Ghana. I can help with general legal information about Ghana's courts and with our services:\n\n• Filing a case online (staff file at the court on your behalf)\n• Fees and payment breakdowns\n• Public hearing schedules\n• Finding a lawyer or requesting legal assistance\n• Drafting documents such as statements of claim or demand letters (clearly-labelled drafts, not legal advice)\n\nWhat would you like to know?${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: DEFAULT_SUGGESTIONS,
  };
}

function servicesReply(): AssistantReply {
  return {
    reply: `eJustice Ghana is an online gateway to Ghana's courts. What we do:\n\n• Case filing service — you apply online, we prepare and file the documents at the court on your behalf. Fees are the statutory court fee plus our service charge.\n• Case tracking — follow every stage of your application and case in the portal.\n• Messaging — talk to the staff handling your file.\n• Hearing schedules — public hearing lists published from court registries.\n• Find a lawyer — a searchable directory, including paid featured listings.\n• Legal assistance — request a lawyer match handled by our staff.\n\nWe never decide cases — that remains the exclusive role of the courts.${DISCLAIMER_LINE}`,
    kind: "info",
    suggestions: DEFAULT_SUGGESTIONS,
  };
}

/* ------------------------------------------------------------------ */
/* Drafting intent                                                     */

interface DraftExtraction {
  claimant?: string;
  defendant?: string;
  amount?: string;
  facts?: string;
  dates?: string;
  relief?: string;
}

function extractDraftDetails(question: string): DraftExtraction {
  const out: DraftExtraction = {};

  const claimant = question.match(
    /(?:my name is|i am|i,|from)\s+([A-Z][A-Za-z'’.-]+(?:\s+[A-Z][A-Za-z'’.-]+){0,3})/,
  );
  if (claimant) out.claimant = claimant[1];

  const defendant =
    question.match(
      /(?:against|v(?:s|\.|ersus)?|sue|owes? me,?|owed by)\s+([A-Z][A-Za-z'’.-]+(?:\s+[A-Z][A-Za-z'’.-]+){0,3})/,
    ) ??
    question.match(
      /(?:tenant|debtor|defendant)\s+([A-Z][A-Za-z'’.-]+(?:\s+[A-Z][A-Za-z'’.-]+)?)/i,
    );
  if (defendant) out.defendant = defendant[1];

  const amount =
    question.match(/(?:GH₵|GHS|GH¢|GHc)\s*([\d,]+(?:\.\d{1,2})?)/i) ??
    question.match(/(?:amount of|sum of|owes? me|arrears of)\s+([\d,]+(?:\.\d{1,2})?)/i);
  if (amount) out.amount = amount[1];

  const dates =
    question.match(
      /\b\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b/i,
    ) ?? question.match(/\b\d{4}-\d{2}-\d{2}\b/);
  if (dates) out.dates = dates[0];

  // Facts: everything after a "facts:" style marker, or a descriptive
  // sentence long enough to carry narrative content.
  const factsMarker = question.match(/facts?:\s*([\s\S]+)/i);
  if (factsMarker) {
    out.facts = factsMarker[1].slice(0, 1200);
  } else {
    const sentences = question
      .split(/[.\n]/)
      .map((s) => s.trim())
      .filter(
        (s) =>
          s.length > 30 &&
          /\b(on|because|when|agreed|invoice|loan|borrowed|sold|rented|rent|paid|services|contract| arrears|owed|failed)\b/i.test(
            s,
          ),
      );
    if (sentences.length > 0) out.facts = sentences.slice(0, 4).join(". ").slice(0, 1200);
  }

  const relief = question.match(
    /(?:i want|i am seeking|seeking|relief:?)\s+([\s\S]{3,200})/i,
  );
  if (relief) out.relief = relief[1].split(/[.\n]/)[0]!;

  return out;
}

function draftKindOf(question: string): "claim" | "defence" | "demand" | "letter" {
  if (
    /\b(defence|defense|defend|respond(?:ing)? to (?:a |the )?(?:claim|writ)|answer to claim)\b/i.test(
      question,
    )
  )
    return "defence";
  if (
    /\b(statement of claim|claim against|sue|suing|recover|recovery|debt)\b/i.test(
      question,
    )
  )
    return "claim";
  if (
    /\b(demand|owe|owes|arrears|tenanc|landlord|tenant|notice to quit|rent)\b/i.test(
      question,
    )
  )
    return "demand";
  return "letter";
}

function buildDraft(question: string, ex: DraftExtraction): string {
  const kind = draftKindOf(question);
  const claimant = fill(ex.claimant, "Claimant / your full name");
  const defendant = fill(ex.defendant, "Other party's full name");
  const amount = fill(ex.amount, "Amount");
  const facts = ex.facts?.trim()
    ? ex.facts
        .split(/[.\n]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map(
          (s, i) =>
            `${i + 1}. ${s.replace(/^(?:and\s+)?/i, "")}${/[.!?]$/.test(s) ? "" : "."}`,
        )
        .join("\n")
    : `[TO COMPLETE: numbered statement of what happened, in order]`;
  const dates = fill(ex.dates, "Key dates");
  const relief = fill(
    ex.relief ?? (ex.amount ? `payment of GH₵ ${ex.amount}` : undefined),
    "What you want the court to order",
  );

  if (kind === "claim") {
    return `DRAFT — for review by a qualified lawyer

IN THE ${"[TO COMPLETE: court, e.g. High Court, Accra]"}
Held at ${"[TO COMPLETE: town]"} — suit no. [TO COMPLETE]

BETWEEN:
${claimant} — Claimant
and
${defendant} — Defendant

STATEMENT OF CLAIM

1. The Claimant is ${"[TO COMPLETE: brief description of the claimant]"}. At all material times the Defendant resides at ${"[TO COMPLETE: defendant's address]"}.
2. The Claimant's claim arises from the following facts:
${facts}
3. Key dates relied on: ${dates}.
4. As a result of the Defendant's conduct, the Claimant has suffered a loss of GH₵ ${amount}.
5. WHEREFORE the Claimant claims against the Defendant:
   a. ${relief}
   b. Interest on the said amount at the prevailing bank rate from the date of demand until full payment.
   c. Costs of this suit.
   d. Any further or other relief as this Honourable Court may deem fit.

Filed by: ${claimant}${DISCLAIMER_LINE}`;
  }

  if (kind === "defence") {
    return `DRAFT — for review by a qualified lawyer

IN THE ${"[TO COMPLETE: court]"}
Suit no. [TO COMPLETE]

BETWEEN:
${fill(ex.claimant, "Claimant's name as it appears on the writ")} — Claimant
and
${fill(ex.defendant, "Defendant (your) full name")} — Defendant

STATEMENT OF DEFENCE OF THE DEFENDANT

1. The Defendant admits paragraphs [TO COMPLETE: paragraph numbers admitted] of the Statement of Claim and denies the remaining paragraphs.
2. The Defendant's account of the facts is as follows:
${facts}
3. Key dates relied on: ${dates}.
4. The Defendant denies that the Claimant is entitled to the relief claimed, or any part of it, and puts the Claimant to strict proof of: ${"[TO COMPLETE: what the claimant must prove, e.g. the debt and the amount]"}.
5. WHEREFORE the Defendant prays this Honourable Court to dismiss the Claimant's claim with costs.

Filed by: ${defendant}${DISCLAIMER_LINE}`;
  }

  if (kind === "demand") {
    return `DRAFT — for review by a qualified lawyer

${fill(ex.claimant, "Your full name")}
${"[TO COMPLETE: your address]"}
${"[TO COMPLETE: date]"}

To: ${defendant}
${"[TO COMPLETE: recipient's address]"}

DEMAND FOR PAYMENT / NOTICE

Dear Sir/Madam,

DEMAND — ${fill(ex.relief ?? (ex.amount ? `outstanding sum of GH₵ ${ex.amount}` : undefined), "the demand in one line")}

1. I refer to the following facts:
${facts}
2. Key dates relied on: ${dates}.
3. The sum now outstanding is GH₵ ${amount}.
4. DEMAND is hereby made for payment of the full outstanding sum of GH₵ ${amount} within [TO COMPLETE: e.g. 14] days of the date of this letter, by payment into [TO COMPLETE: account or payment method].
5. Failing payment within that period, I shall be constrained to commence legal proceedings against you without further notice, and this letter will be tendered in evidence of the demand.

Yours faithfully,
${claimant}${DISCLAIMER_LINE}`;
  }

  return `DRAFT — for review by a qualified lawyer

${fill(ex.claimant, "Sender's full name / organisation")}
${"[TO COMPLETE: sender's address]"}
${"[TO COMPLETE: date]"}

To: ${defendant}
${"[TO COMPLETE: recipient's address]"}

RE: ${fill(ex.relief ?? "[TO COMPLETE: subject of the letter]", "Subject line")}

Dear Sir/Madam,

1. ${facts}
2. Key dates relied on: ${dates}.
3. ${ex.amount ? `The sum in dispute is GH₵ ${amount}.` : "[TO COMPLETE: the specific request or amount]"}
4. I would be grateful for your response within [TO COMPLETE: e.g. 14] days of the date of this letter.

Yours faithfully,
${claimant}${DISCLAIMER_LINE}`;
}

function draftReply(question: string): AssistantReply {
  const ex = extractDraftDetails(question);
  const hasParties = !!ex.claimant || !!ex.defendant;
  const hasFacts = !!ex.facts || !!ex.amount || !!ex.dates;

  if (!hasParties || !hasFacts) {
    const missing: string[] = [];
    if (!hasParties) missing.push("the parties (who you are, and who the other side is)");
    if (!ex.facts) missing.push("what happened, in order");
    if (!ex.dates) missing.push("the key dates");
    if (!ex.amount) missing.push("the amount in dispute (GH₵), if any");
    missing.push("what you want (the outcome you are seeking)");
    return {
      reply: `I can draft that as a clearly-labelled draft document. To do it properly, reply with:\n\n• ${missing.join("\n• ")}\n\nFor example: "My name is Akosia Mensah of 12 Ring Road, Accra. Draft a tenancy demand letter to Kojo Brown of Flat 3, Osu, who owes GH₵ 4,800 in rent arrears from 1 March 2026; I want payment within 14 days." Once you give me those details I will produce the draft with any gaps marked as placeholders.${DISCLAIMER_LINE}`,
      kind: "clarify",
      suggestions: [
        "Draft a statement of claim",
        "Draft a tenancy demand letter",
        "What does it cost to file a case?",
      ],
    };
  }

  return {
    reply: buildDraft(question, ex),
    kind: "draft",
    suggestions: [
      "Draft a statement of defence",
      "Request legal assistance",
      "How do I file a case online?",
    ],
  };
}

/* ------------------------------------------------------------------ */
/* Dispatcher                                                          */

async function localAnswer(question: string): Promise<AssistantReply> {
  const q = question.toLowerCase();
  if (RE.draft.test(q)) return draftReply(question);
  if (RE.cost.test(q)) return costReply();
  if (RE.hearing.test(q)) return hearingsReply();
  if (RE.assistance.test(q)) return assistanceReply();
  if (RE.lawyer.test(q)) return lawyerReply();
  if (RE.track.test(q)) return trackReply();
  if (RE.courts.test(q)) return courtsReply();
  if (RE.contact.test(q)) return contactReply();
  if (RE.file.test(q)) return filingReply();
  if (RE.greeting.test(q) && question.length <= 40) return greetingReply();
  return servicesReply();
}

/** Main entry point — try the configured LLM, fall back locally.
 *  DeepSeek is the preferred provider (with GhaLII research grounding
 *  injected); OpenAI and Anthropic remain as compatible alternates. */
export async function answerAssistant(
  question: string,
  history: AssistantHistoryItem[] = [],
): Promise<AssistantReply> {
  const trimmed = question.trim();
  try {
    if (deepseekConfigured()) return await answerWithDeepSeek(trimmed, history);
    if (process.env.OPENAI_API_KEY) return await callOpenAI(trimmed, history);
    if (process.env.ANTHROPIC_API_KEY) return await callAnthropic(trimmed, history);
  } catch (err) {
    console.error("[assistant] provider call failed, using local engine:", err);
  }
  return localAnswer(trimmed);
}

/* ------------------------------------------------------------------ */
/* Streaming                                                           */
/* ------------------------------------------------------------------ */

/** Gap between replayed chunks for providers that cannot stream natively. */
const TYPING_CHUNK_MS = 12;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Reveals finished text progressively, chunk by chunk. */
async function* replayTyping(
  text: string,
  signal?: AbortSignal,
): AsyncGenerator<AssistantStreamEvent> {
  const chunks = chunkForTyping(text);
  for (let i = 0; i < chunks.length; i += 1) {
    if (signal?.aborted) return;
    yield { type: "delta", text: chunks[i] ?? "" };
    if (i < chunks.length - 1) await sleep(TYPING_CHUNK_MS);
  }
}

async function* replayReply(
  reply: AssistantReply,
  signal?: AbortSignal,
): AsyncGenerator<AssistantStreamEvent> {
  if (reply.sources && reply.sources.length > 0) {
    yield { type: "sources", sources: reply.sources };
  }
  yield* replayTyping(reply.reply, signal);
  yield { type: "suggestions", suggestions: reply.suggestions ?? [] };
  yield { type: "done" };
}

/**
 * Streaming entry point for the chat widget.
 *
 * DeepSeek tokens are forwarded the instant they arrive, so the answer
 * types itself out like ChatGPT. Providers without native streaming (and
 * the deterministic local engine) are replayed in chunks, so every path
 * has the same live feel. Progress and citations are emitted as separate
 * events, and an interrupted generation ends cleanly instead of throwing.
 */
export async function* answerAssistantStream(
  question: string,
  history: AssistantHistoryItem[] = [],
  options: { signal?: AbortSignal } = {},
): AsyncGenerator<AssistantStreamEvent> {
  const trimmed = question.trim();
  const signal = options.signal;

  if (!trimmed) {
    yield { type: "error", text: "Please type a question so I can help." };
    yield { type: "done" };
    return;
  }

  const researching = legalResearchConfigured() && needsLegalResearch(trimmed);
  yield {
    type: "status",
    text: researching ? "Checking Ghanaian legislation and case law…" : "Thinking…",
  };

  if (deepseekConfigured()) {
    let emitted = 0;
    try {
      const { messages, sources } = await buildLlmMessages(trimmed, history);
      if (sources.length > 0) {
        yield { type: "sources", sources: sourceChips(sources) };
      }

      for await (const delta of streamDeepSeek(messages, { maxTokens: 1800, signal })) {
        if (signal?.aborted) return;
        const room = MAX_STREAM_CHARS - emitted;
        if (room <= 0) break;
        const piece = delta.length > room ? delta.slice(0, room) : delta;
        emitted += piece.length;
        yield { type: "delta", text: piece };
      }

      if (emitted === 0) throw new Error("DeepSeek stream produced no content");

      yield { type: "suggestions", suggestions: suggestionsForConfig() };
      yield { type: "done" };
      return;
    } catch (err) {
      if (signal?.aborted) return;
      console.error("[assistant] DeepSeek stream failed:", err);
      if (emitted > 0) {
        yield {
          type: "error",
          text: "\n\nThe connection was interrupted — please try again.",
        };
        yield { type: "done" };
        return;
      }
      // Nothing reached the user yet: answer locally rather than making
      // them wait through a second failing provider call.
      yield* replayReply(await localAnswer(trimmed), signal);
      return;
    }
  }

  try {
    yield* replayReply(await answerAssistant(trimmed, history), signal);
  } catch (err) {
    console.error("[assistant] streaming answer failed:", err);
    yield* replayReply(
      {
        reply: "Something went wrong on our side. Please try again in a moment.",
        kind: "error",
      },
      signal,
    );
  }
}

/** Live case types, for the widget's server-rendered bits if needed. */
export async function assistantFeeSummary(): Promise<string> {
  const first = await getCaseType("civil-debt-recovery");
  return first
    ? `${first.name}: ${formatGhs(first.statutoryFee)} + ${formatGhs(first.serviceCharge)}`
    : "";
}
