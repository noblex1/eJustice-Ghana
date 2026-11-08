/**
 * DEMO-ONLY seed data. Every record here is clearly labelled demo content
 * and must never be mixed with production cases or fictional judgments.
 * Court names follow Ghana's real court-structure patterns but are
 * illustrative placeholder records pending official directory data.
 */
import type {
  AuditEvent,
  CaseEvent,
  CaseRecord,
  Court,
  DraftRecord,
  Hearing,
  Invitation,
  Judgment,
  LawyerListing,
  Notification,
  Profile,
  PublicResource,
  StoredDocument,
} from "../types";

export interface DemoDB {
  profiles: (Profile & { passwordHash: string })[];
  courts: Court[];
  cases: CaseRecord[];
  caseEvents: CaseEvent[];
  documents: StoredDocument[];
  hearings: Hearing[];
  notifications: Notification[];
  auditEvents: AuditEvent[];
  lawyers: LawyerListing[];
  resources: PublicResource[];
  invitations: Invitation[];
  drafts: DraftRecord[];
  judgments: Judgment[];
  counters: { cases: number; hearings: number; docs: number };
}

const iso = (daysAgo: number, hour = 9): string => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};
const isoFuture = (daysAhead: number, hour = 9): string => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

/* Demo accounts — the shared placeholder password lives in constants.ts */

export function buildSeed(): DemoDB {
  const courts: Court[] = [
    { id: "c-acc-hi", name: "High Court, Accra", type: "High Court", region: "Greater Accra", district: "Accra Metropolitan", createdAt: iso(400) },
    { id: "c-acc-ci", name: "Circuit Court, Accra", type: "Circuit Court", region: "Greater Accra", district: "Accra Metropolitan", createdAt: iso(400) },
    { id: "c-acc-di", name: "District Court, Adjabeng", type: "District Court", region: "Greater Accra", district: "Accra Metropolitan", createdAt: iso(400) },
    { id: "c-kum-hi", name: "High Court, Kumasi", type: "High Court", region: "Ashanti", district: "Kumasi Metropolitan", createdAt: iso(400) },
    { id: "c-kum-di", name: "District Court, Asokwa", type: "District Court", region: "Ashanti", district: "Kumasi Metropolitan", createdAt: iso(400) },
    { id: "c-tema-ci", name: "Circuit Court, Tema", type: "Circuit Court", region: "Greater Accra", district: "Tema Metropolitan", createdAt: iso(400) },
    { id: "c-tam-hi", name: "High Court, Tamale", type: "High Court", region: "Northern", district: "Tamale Metropolitan", createdAt: iso(400) },
    { id: "c-cape-di", name: "District Court, Cape Coast", type: "District Court", region: "Central", district: "Cape Coast Metropolitan", createdAt: iso(400) },
    { id: "c-tak-ci", name: "Circuit Court, Takoradi", type: "Circuit Court", region: "Western", district: "Sekondi-Takoradi Metropolitan", createdAt: iso(400) },
    { id: "c-hofa", name: "Court of Appeal, Accra", type: "Court of Appeal", region: "Greater Accra", district: "Accra Metropolitan", createdAt: iso(400) },
  ];

  const profiles: DemoDB["profiles"] = [
    { id: "u-admin", email: "admin@ejustice.demo", fullName: "Akosua Mensah", role: "admin", status: "active", createdAt: iso(300), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-reg-acc", email: "registrar.accra@ejustice.demo", fullName: "Yaw Boateng", role: "registrar", courtId: "c-acc-hi", status: "active", createdAt: iso(280), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-reg-kum", email: "registrar.kumasi@ejustice.demo", fullName: "Abena Ofori", role: "registrar", courtId: "c-kum-hi", status: "active", createdAt: iso(280), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-judge", email: "judge.tetteh@ejustice.demo", fullName: "Justice D. Tetteh", role: "judge", courtId: "c-acc-hi", status: "active", createdAt: iso(260), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-lawyer", email: "counsel.abafo@ejustice.demo", fullName: "Nana A. Abafo (Esq.)", role: "lawyer", status: "active", createdAt: iso(240), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-party-kwame", email: "party.kwame@ejustice.demo", fullName: "Kwame Asare", role: "party", status: "active", createdAt: iso(60), phone: "024 000 0001", passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-party-efua", email: "party.efua@ejustice.demo", fullName: "Efua Darko", role: "party", status: "active", createdAt: iso(45), phone: "055 000 0002", passwordHash: hash(DEMO_PASSWORD) },
  ];

  const cases: CaseRecord[] = [
    {
      id: "cs-0001",
      reference: "EJ-2026-000001",
      caseType: "civil-debt-recovery",
      courtId: "c-acc-hi",
      title: "Payment of outstanding invoice — Brightline Supplies (demo)",
      status: "submitted",
      parties: [
        { userId: "u-party-kwame", role: "claimant", fullName: "Kwame Asare", isRegistered: true, address: "12 Ring Road East, Osu, Accra", email: "party.kwame@ejustice.demo", phone: "024 000 0001" },
        { userId: "", role: "defendant", fullName: "Brightline Supplies Ltd (demo)", isRegistered: false, address: "44 Spintex Road, Accra", email: "" },
      ],
      filedById: "u-party-kwame",
      amountClaimed: 18500,
      description:
        "DEMO DATA — In January 2026 the claimant delivered goods and services under invoice INV-2026-041. Despite repeated written demands, the defendant has failed to pay the outstanding balance of GH₵ 18,500. The claimant seeks payment of the debt, interest and costs.",
      createdAt: iso(9, 10),
      updatedAt: iso(9, 10),
    },
    {
      id: "cs-0002",
      reference: "EJ-2026-000002",
      caseType: "civil-debt-recovery",
      courtId: "c-kum-hi",
      title: "Recovery of rent arrears — Adum property (demo)",
      status: "accepted",
      parties: [
        { userId: "u-party-efua", role: "claimant", fullName: "Efua Darko", isRegistered: true, address: "8 Harper Road, Adum, Kumasi", email: "party.efua@ejustice.demo", phone: "055 000 0002" },
        { userId: "", role: "defendant", fullName: "Yaw Osei (demo)", isRegistered: false, address: "8 Harper Road, Adum, Kumasi", email: "" },
      ],
      filedById: "u-party-efua",
      amountClaimed: 7200,
      description:
        "DEMO DATA — The claimant seeks recovery of six months of unpaid rent on a commercial unit in Adum. The tenancy agreement and payment records are attached to the filing.",
      assignedJudgeId: "u-judge",
      createdAt: iso(20, 11),
      updatedAt: iso(16, 9),
    },
  ];

  const caseEvents: CaseEvent[] = [
    { id: "e-1", caseId: "cs-0001", type: "filed", label: "Filing submitted", detail: "Civil claim — debt recovery submitted for registrar review.", actorId: "u-party-kwame", actorLabel: "Kwame Asare", at: iso(9, 10) },
    { id: "e-2", caseId: "cs-0002", type: "filed", label: "Filing submitted", detail: "Civil claim — debt recovery submitted for registrar review.", actorId: "u-party-efua", actorLabel: "Efua Darko", at: iso(20, 11) },
    { id: "e-3", caseId: "cs-0002", type: "accepted", label: "Case accepted", detail: "Filing accepted after registrar review.", actorId: "u-reg-kum", actorLabel: "Abena Ofori (Registrar)", at: iso(16, 9) },
  ];

  const hearings: Hearing[] = [
    {
      id: "h-1",
      caseId: "cs-0002",
      courtId: "c-kum-hi",
      startsAt: isoFuture(10, 9),
      durationMinutes: 60,
      type: "directions",
      status: "scheduled",
      location: "Court 2, High Court, Kumasi",
      note: "Directions hearing. Parties to bring tenancy agreement.",
      isPublic: true,
      createdAt: iso(15),
      updatedAt: iso(15),
    },
    {
      id: "h-2",
      caseId: "cs-0002",
      courtId: "c-kum-hi",
      startsAt: isoFuture(40, 9),
      durationMinutes: 120,
      type: "trial",
      status: "scheduled",
      location: "Court 2, High Court, Kumasi",
      isPublic: false,
      createdAt: iso(15),
      updatedAt: iso(15),
    },
  ];

  /** §5 Professional directory — ILLUSTRATIVE DEMO LISTINGS ONLY.
   *  Fictional placeholder records. Real production data must come from
   *  the General Legal Council's official roll; the platform never
   *  invents professional identities. */
  const lawyers: LawyerListing[] = [
    {
      id: "lw-1",
      userId: "u-lawyer",
      fullName: "Nana A. Abafo (Esq.) (demo)",
      practice: "Abafo & Partners (demo)",
      region: "Greater Accra",
      town: "Accra",
      areas: ["Civil litigation", "Commercial"],
      phone: "030 111 0011",
      email: "counsel.abafo@ejustice.demo",
      calledYear: 2009,
      ghanaBarNumber: "BAR/2009/0112",
      note: "Registered portal user — can file and follow cases online.",
      createdAt: iso(200),
    },
    {
      id: "lw-2",
      fullName: "K. Adjei-Nyarko (demo)",
      practice: "Adjei-Nyarko Chambers (demo)",
      region: "Greater Accra",
      town: "Accra",
      areas: ["Commercial", "Alternative dispute resolution"],
      phone: "030 111 0012",
      calledYear: 2013,
      createdAt: iso(200),
    },
    {
      id: "lw-3",
      fullName: "E. Boakye Fordjour (demo)",
      practice: "Boakye Fordjour & Co. (demo)",
      region: "Ashanti",
      town: "Kumasi",
      areas: ["Land & property", "Civil litigation"],
      phone: "032 111 0013",
      calledYear: 2011,
      createdAt: iso(190),
    },
    {
      id: "lw-4",
      fullName: "A. Quayson Mensah (demo)",
      practice: "Quayson Mensah Legal (demo)",
      region: "Central",
      town: "Cape Coast",
      areas: ["Family", "Labour & employment"],
      calledYear: 2016,
      createdAt: iso(190),
    },
    {
      id: "lw-5",
      fullName: "S. Wuni Dery (demo)",
      practice: "Dery & Associates (demo)",
      region: "Northern",
      town: "Tamale",
      areas: ["Civil litigation", "Criminal"],
      calledYear: 2014,
      createdAt: iso(180),
    },
    {
      id: "lw-6",
      fullName: "M. Ewurabena Hutchful (demo)",
      practice: "Hutchful Law Office (demo)",
      region: "Western",
      town: "Takoradi",
      areas: ["Commercial", "Family"],
      calledYear: 2018,
      createdAt: iso(180),
    },
    {
      id: "lw-7",
      fullName: "T. Osei-Bonsu (Esq.) (demo)",
      practice: "Osei-Bonsu Legal Consult (demo)",
      region: "Ashanti",
      town: "Kumasi",
      areas: ["Criminal", "Labour & employment"],
      phone: "032 111 0014",
      calledYear: 2021,
      ghanaBarNumber: "BAR/2021/0388",
      // Signup-created listings arrive like this until an admin verifies
      // the bar enrolment — shown here so the admin queue is exercisable.
      verification: "pending",
      createdAt: iso(6),
    },
  ];

  const resources: PublicResource[] = [
    {
      id: "r-1",
      title: "Judicial Service of Ghana — official website",
      description: "Official information about the courts of Ghana and registry services.",
      url: "https://www.judicial.gov.gh",
      category: "law",
      approved: true,
      createdAt: iso(30),
    },
    {
      id: "r-2",
      title: "Guide — steps in a civil claim (demo)",
      description: "An overview of how a civil claim usually proceeds, from filing to judgment.",
      url: "https://www.judicial.gov.gh",
      category: "guide",
      approved: true,
      createdAt: iso(30),
    },
    {
      id: "r-3",
      title: "General claim form reference (demo)",
      description: "A sample of the information usually required for a civil filing.",
      url: "https://www.judicial.gov.gh",
      category: "form",
      approved: true,
      createdAt: iso(30),
    },
  ];

  const invitations: Invitation[] = [
    {
      id: "i-1",
      email: "new.registrar.tamale@ejustice.demo",
      role: "registrar",
      courtId: "c-tam-hi",
      status: "pending",
      invitedBy: "u-admin",
      invitedAt: iso(3),
    },
  ];

  const auditEvents: AuditEvent[] = [
    { id: "ae-1", at: iso(16, 9), actorId: "u-reg-kum", actorLabel: "Abena Ofori (Registrar)", action: "case.accepted", targetType: "case", targetId: "cs-0002", detail: "Filing accepted after review." },
    { id: "ae-2", at: iso(20, 11), actorId: "u-party-efua", actorLabel: "Efua Darko", action: "case.filed", targetType: "case", targetId: "cs-0002", detail: "Civil claim — debt recovery." },
  ];

  /* Judgments library (Tier 3 #6) — clearly-labelled demo decisions for
   * exercising the public search; never presented as real case law. */
  const judgments: Judgment[] = [
    {
      id: "j-1",
      title: "Asare v. Mensah (demo)",
      courtId: "c-acc-hi",
      caseRef: "EJ-2026-000001",
      decidedOn: iso(14).slice(0, 10),
      summary:
        "Debt recovery claim. The court considered whether a delivery receipt signed by the defendant's storekeeper binds the defendant.",
      body:
        "The plaintiff, a licensed timber dealer, sued for the price of goods delivered to the defendant's Sawmill and received by the defendant's storekeeper. HELD: (1) An employee acting within the scope of ordinary business may bind his principal for the receipt of goods; the storekeeper's signature was therefore effective. (2) Payment terms of thirty days were inferred from the course of dealing between the parties. (3) Judgment entered for the plaintiff with interest at the average bank rate from the date of writ. NOTE — this is DEMO content for exercising the judgments library; it is not a real decision.",
      approved: true,
      createdById: "u-admin",
      createdAt: iso(13),
    },
    {
      id: "j-2",
      title: "Darko v. Adjei Contract Works (demo)",
      courtId: "c-kum-hi",
      decidedOn: iso(40).slice(0, 10),
      summary:
        "Construction dispute over defective works. Considered the duty of a main contractor to a subsequent purchaser of a house.",
      body:
        "The plaintiff purchased a dwelling later found to suffer from defective drainage installed by the defendant contractor. HELD: (1) A contractor owes a duty of care in workmanship foreseeable to be relied upon by subsequent owners. (2) The limitation period runs from discovery, not completion. (3) Damages assessed at the reasonable cost of reinstatement. NOTE — this is DEMO content for exercising the judgments library; it is not a real decision.",
      approved: true,
      createdById: "u-admin",
      createdAt: iso(39),
    },
    {
      id: "j-3",
      title: "Republic v. Registrar of Companies, ex parte Ofori (demo)",
      courtId: "c-hofa",
      decidedOn: iso(75).slice(0, 10),
      summary:
        "Judicial review of a refusal to register a company name. Considered the standard of Wednesbury unreasonableness in administrative decisions.",
      body:
        "The applicant sought an order of mandamus compelling the Registrar to register a company name earlier refused as identical to an existing mark. HELD: (1) A decision-maker must direct itself correctly on the law; a misdirection vitiates the decision. (2) Unreasonableness is established where a decision no reasonable authority could have reached on the material. (3) Mandamus issued; the Registrar was ordered to reconsider within 14 days. NOTE — this is DEMO content for exercising the judgments library; it is not a real decision.",
      approved: true,
      createdById: "u-admin",
      createdAt: iso(74),
    },
    {
      id: "j-4",
      title: "Boateng v. Ghana Cargo Co. (demo)",
      courtId: "c-tak-ci",
      decidedOn: iso(100).slice(0, 10),
      summary:
        "Employment termination dispute. Considered whether summary dismissal for alleged theft satisfies the fair-hearing standard.",
      body:
        "The plaintiff was dismissed for alleged theft of consignment goods without being given an opportunity to respond to the accusation. HELD: (1) Summary dismissal requires an investigation and an opportunity for the employee to be heard; the audi alteram partem rule applies to private employment. (2) Damages equivalent to two months' pay per year of service awarded. (3) A certificate of contest refused. NOTE — this is DEMO content for exercising the judgments library; it is not a real decision.",
      approved: false,
      createdById: "u-admin",
      createdAt: iso(99),
    },
  ];

  return {
    profiles,
    courts,
    cases,
    caseEvents,
    documents: [],
    hearings,
    notifications: [
      { id: "n-1", userId: "u-party-efua", title: "Hearing scheduled", body: "A directions hearing has been scheduled for your case EJ-2026-000002.", link: "/portal/cases/cs-0002", readAt: null, createdAt: iso(15) },
    ],
    auditEvents,
    lawyers,
    resources,
    invitations,
    drafts: [],
    judgments,
    counters: { cases: 2, hearings: 2, docs: 0 },
  };
}

import { createHash } from "crypto";
import { DEMO_PASSWORD } from "../constants";
export function hash(pw: string): string {
  return createHash("sha256").update(`ejustice-demo:${pw}`).digest("hex");
}
