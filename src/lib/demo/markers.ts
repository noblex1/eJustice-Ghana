/**
 * Markers used to keep seeded demo records out of public production pages.
 *
 * The demo store still carries illustrative records for internal portal
 * workflows and tests, but public queries must never surface them — even
 * when a stale `.data/demo-db.json` or an older Supabase seed is present.
 */
import type {
  CaseRecord,
  Judgment,
  LawyerListing,
  PublicResource,
  ScheduledHearing,
} from "@/lib/types";

const DEMO_TEXT = /\(demo\)|\bdemo\b|\bdemo data\b/i;

export function looksLikeDemo(...values: (string | undefined | null)[]): boolean {
  return values.some((value) => !!value && DEMO_TEXT.test(value));
}

export function isDemoLawyer(listing: LawyerListing): boolean {
  return /^lw-\d+$/.test(listing.id) || looksLikeDemo(listing.fullName, listing.practice);
}

export function isDemoJudgment(judgment: Judgment): boolean {
  return /^j-\d+$/.test(judgment.id) || looksLikeDemo(judgment.title, judgment.body);
}

export function isDemoScheduledHearing(hearing: ScheduledHearing): boolean {
  return (
    /^sh-\d+$/.test(hearing.id) ||
    looksLikeDemo(hearing.caseRef, hearing.caseTitle, hearing.note)
  );
}

export function isDemoResource(resource: PublicResource): boolean {
  return /^r-\d+$/.test(resource.id) || looksLikeDemo(resource.title, resource.description);
}

export function isDemoCase(kase: CaseRecord): boolean {
  return (
    /^cs-/.test(kase.id) ||
    looksLikeDemo(kase.title, kase.description, ...kase.parties.map((p) => p.fullName))
  );
}
