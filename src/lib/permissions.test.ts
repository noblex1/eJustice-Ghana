import { describe, it, expect } from "vitest";
import {
  canViewCase,
  canReviewFilings,
  canManageHearings,
  canAddCaseDocument,
  canSubmitCorrections,
  canManageUsers,
  canReferCase,
  canPublishCourtNotice,
  canAccessCourt,
  canAssignJudicialOfficer,
  canLinkAppeal,
  userCourtIds,
} from "@/lib/permissions";
import type { CaseRecord, Profile } from "@/lib/types";

const profile = (
  id: string,
  role: Profile["role"],
  courtId?: string,
  status: Profile["status"] = "active",
  courtIds?: string[],
): Profile => ({
  id,
  email: `${id}@ejustice.demo`,
  fullName: id,
  role,
  courtId,
  courtIds,
  status,
  createdAt: "2026-01-01T00:00:00Z",
});

const caseOf = (over: Partial<CaseRecord> = {}): CaseRecord => ({
  id: "cs-1",
  reference: "EJ-2026-000001",
  caseType: "civil-debt-recovery",
  courtId: "c-acc-hi",
  title: "Demo claim",
  status: "submitted",
  parties: [{ userId: "u-party", role: "claimant", fullName: "Party", isRegistered: true, address: "x" }],
  filedById: "u-party",
  amountClaimed: 100,
  description: "Demo",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
  ...over,
});

describe("case visibility (least privilege)", () => {
  it("parties see their own cases", () => {
    expect(canViewCase(profile("u-party", "party"), caseOf())).toBe(true);
  });

  it("unrelated accounts see nothing", () => {
    expect(canViewCase(profile("u-stranger", "party"), caseOf())).toBe(false);
    expect(canViewCase(null, caseOf())).toBe(false);
  });

  it("registrars are scoped to their own court", () => {
    const courtRegistrar = caseOf();
    expect(canViewCase(profile("u-reg", "registrar", "c-acc-hi"), courtRegistrar)).toBe(true);
    expect(canViewCase(profile("u-reg-kum", "registrar", "c-kum-hi"), courtRegistrar)).toBe(false);
  });

  it("a judge role does NOT grant access to every case", () => {
    expect(canViewCase(profile("u-judge", "judge", "c-acc-hi"), caseOf())).toBe(true);
    expect(canViewCase(profile("u-judge", "judge", "c-kum-hi"), caseOf())).toBe(false);
  });

  it("an assigned judge can see the case even at another court", () => {
    expect(canViewCase(profile("u-judge", "judge", "c-kum-hi"), caseOf({ assignedJudgeId: "u-judge" }))).toBe(true);
  });

  it("suspended accounts are locked out", () => {
    expect(canViewCase(profile("u-party", "party", undefined, "suspended"), caseOf())).toBe(false);
  });
});

describe("multi-court affiliations (five-level expansion)", () => {
  it("an official serving two courts can act for both", () => {
    const dual = profile("u-reg", "registrar", "c-acc-hi", "active", ["c-acc-di"]);
    expect(userCourtIds(dual)).toEqual(["c-acc-hi", "c-acc-di"]);
    expect(canViewCase(dual, caseOf({ courtId: "c-acc-di" }))).toBe(true);
    expect(canViewCase(dual, caseOf({ courtId: "c-acc-hi" }))).toBe(true);
    // …but not for a court they do not serve.
    expect(canViewCase(dual, caseOf({ courtId: "c-kum-hi" }))).toBe(false);
  });

  it("court-level access is admin-wide, official-scoped, closed to the rest", () => {
    expect(canAccessCourt(profile("u-admin", "admin"), "c-any")).toBe(true);
    expect(canAccessCourt(profile("u-reg", "registrar", "c-acc-hi"), "c-acc-hi")).toBe(true);
    expect(canAccessCourt(profile("u-reg", "registrar", "c-acc-hi"), "c-supreme")).toBe(false);
    expect(canAccessCourt(profile("u-party", "party"), "c-acc-hi")).toBe(false);
    expect(canAccessCourt(profile("u-staff", "staff"), "c-acc-hi")).toBe(false);
    expect(canAccessCourt(null, "c-acc-hi")).toBe(false);
  });

  it("a Supreme Court registrar cannot review a Circuit Court filing", () => {
    const supreme = profile("u-reg-sup", "registrar", "c-supreme");
    expect(canReviewFilings(supreme, "c-supreme")).toBe(true);
    expect(canReviewFilings(supreme, "c-acc-ci")).toBe(false);
  });

  it("a District Court registrar can publish notices only for their court(s)", () => {
    const district = profile("u-reg-di", "registrar", "c-acc-di", "active", ["c-kum-di"]);
    expect(canPublishCourtNotice(district, "c-acc-di")).toBe(true);
    expect(canPublishCourtNotice(district, "c-kum-di")).toBe(true);
    expect(canPublishCourtNotice(district, "c-acc-hi")).toBe(false);
  });
});

describe("judicial assignment", () => {
  it("the registrar of the case's court may assign; others may not", () => {
    const registrar = profile("u-reg", "registrar", "c-acc-hi");
    expect(canAssignJudicialOfficer(registrar, caseOf({ status: "accepted" }))).toBe(true);
    expect(canAssignJudicialOfficer(profile("u-reg", "registrar", "c-supreme"), caseOf({ status: "accepted" }))).toBe(false);
    expect(canAssignJudicialOfficer(profile("u-judge", "judge", "c-acc-hi"), caseOf({ status: "accepted" }))).toBe(false);
    expect(canAssignJudicialOfficer(profile("u-party", "party"), caseOf({ status: "accepted" }))).toBe(false);
    expect(canAssignJudicialOfficer(profile("u-admin", "admin"), caseOf({ status: "accepted" }))).toBe(true);
  });

  it("assignment stops once the file is rejected or closed", () => {
    const registrar = profile("u-reg", "registrar", "c-acc-hi");
    expect(canAssignJudicialOfficer(registrar, caseOf({ status: "closed" }))).toBe(false);
    expect(canAssignJudicialOfficer(registrar, caseOf({ status: "rejected" }))).toBe(false);
    expect(canAssignJudicialOfficer(registrar, caseOf({ status: "submitted" }))).toBe(true);
  });
});

describe("appeal linkage across court levels", () => {
  it("only the deciding court's registry (or an admin) records an appeal", () => {
    const highCourtRegistrar = profile("u-reg", "registrar", "c-acc-hi");
    expect(canLinkAppeal(highCourtRegistrar, caseOf({ status: "accepted" }))).toBe(true);
    expect(canLinkAppeal(profile("u-reg", "registrar", "c-hofa"), caseOf({ status: "accepted" }))).toBe(false);
    expect(canLinkAppeal(profile("u-party", "party"), caseOf({ status: "accepted" }))).toBe(false);
    expect(canLinkAppeal(profile("u-admin", "admin"), caseOf({ status: "closed" }))).toBe(true);
  });

  it("an appeal cannot itself be appealed-linked, and open filings cannot", () => {
    const registrar = profile("u-reg", "registrar", "c-acc-hi");
    expect(canLinkAppeal(registrar, caseOf({ status: "accepted", appealOfCaseId: "cs-other" }))).toBe(false);
    expect(canLinkAppeal(registrar, caseOf({ status: "submitted" }))).toBe(false);
    expect(canLinkAppeal(registrar, caseOf({ status: "rejected" }))).toBe(false);
  });
});

describe("registrar review", () => {
  it("only the registrar of the case court can review", () => {
    expect(canReviewFilings(profile("u-reg", "registrar", "c-acc-hi"), "c-acc-hi")).toBe(true);
    expect(canReviewFilings(profile("u-reg", "registrar", "c-acc-hi"), "c-kum-hi")).toBe(false);
    expect(canReviewFilings(profile("u-party", "party"), "c-acc-hi")).toBe(false);
    expect(canReviewFilings(profile("u-admin", "admin"), "c-kum-hi")).toBe(true);
  });
});

describe("hearings + administration", () => {
  it("hearings are managed by registrars/admins only", () => {
    expect(canManageHearings(profile("u-reg", "registrar"))).toBe(true);
    expect(canManageHearings(profile("u-judge", "judge"))).toBe(false);
  });

  it("role administration is admin-only", () => {
    expect(canManageUsers(profile("u-admin", "admin"))).toBe(true);
    expect(canManageUsers(profile("u-reg", "registrar"))).toBe(false);
  });
});

describe("court-not-sitting notices (circular JS/2026/012)", () => {
  it("a registrar may publish only for their own court", () => {
    expect(canPublishCourtNotice(profile("u-reg-acc", "registrar", "c-acc-hi"), "c-acc-hi")).toBe(true);
    expect(canPublishCourtNotice(profile("u-reg-acc", "registrar", "c-acc-hi"), "c-kum-hi")).toBe(false);
  });

  it("administrators may publish for any court; no other role may", () => {
    expect(canPublishCourtNotice(profile("u-admin", "admin"), "c-kum-hi")).toBe(true);
    expect(canPublishCourtNotice(profile("u-judge", "judge", "c-kum-hi"), "c-kum-hi")).toBe(false);
    expect(canPublishCourtNotice(profile("u-staff", "staff"), "c-kum-hi")).toBe(false);
    expect(canPublishCourtNotice(profile("u-party", "party"), "c-kum-hi")).toBe(false);
  });

  it("suspended officials are locked out", () => {
    expect(
      canPublishCourtNotice(profile("u-reg", "registrar", "c-acc-hi", "suspended"), "c-acc-hi"),
    ).toBe(false);
    expect(canPublishCourtNotice(null, "c-acc-hi")).toBe(false);
  });
});

describe("documents and corrections", () => {
  it("parties may add documents while the file is open", () => {
    expect(canAddCaseDocument(profile("u-party", "party"), caseOf())).toBe(true);
    expect(canAddCaseDocument(profile("u-party", "party"), caseOf({ status: "closed" }))).toBe(false);
  });

  it("strangers may never upload", () => {
    expect(canAddCaseDocument(profile("u-stranger", "party"), caseOf())).toBe(false);
  });

  it("only the filer can resubmit corrections, and only when corrections were requested", () => {
    expect(canSubmitCorrections(profile("u-party", "party"), caseOf({ status: "correction_requested" }))).toBe(true);
    expect(canSubmitCorrections(profile("u-party", "party"), caseOf({ status: "submitted" }))).toBe(false);
    expect(canSubmitCorrections(profile("u-other", "party"), caseOf({ status: "correction_requested" }))).toBe(false);
  });
});

describe("referrals (§7)", () => {
  it("the registrar of the current court may refer; other registrars may not", () => {
    expect(canReferCase(profile("u-reg-acc", "registrar", "c-acc-hi"), caseOf({ status: "accepted" }))).toBe(true);
    expect(canReferCase(profile("u-reg-kum", "registrar", "c-kum-hi"), caseOf({ status: "accepted" }))).toBe(false);
  });

  it("administrators may refer any case", () => {
    expect(canReferCase(profile("u-admin", "admin"), caseOf({ status: "accepted" }))).toBe(true);
  });

  it("parties, lawyers and judges may never refer", () => {
    expect(canReferCase(profile("u-party", "party"), caseOf())).toBe(false);
    expect(canReferCase(profile("u-lawyer", "lawyer"), caseOf())).toBe(false);
    expect(canReferCase(profile("u-judge", "judge", "c-acc-hi"), caseOf())).toBe(false);
  });

  it("referral is blocked during corrections and after closure/rejection", () => {
    expect(canReferCase(profile("u-reg-acc", "registrar", "c-acc-hi"), caseOf({ status: "correction_requested" }))).toBe(false);
    expect(canReferCase(profile("u-admin", "admin"), caseOf({ status: "closed" }))).toBe(false);
    expect(canReferCase(profile("u-admin", "admin"), caseOf({ status: "rejected" }))).toBe(false);
  });
});
