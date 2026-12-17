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
  ApplicationDocument,
  ApplicationEvent,
  AssistanceRequest,
  CaseApplication,
  CaseTypeConfig,
  Conversation,
  ConversationMessage,
  Payment,
  ScheduledHearing,
  ServiceConfig,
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
  /* Services platform (v2 MVP) */
  caseTypes: CaseTypeConfig[];
  applications: CaseApplication[];
  applicationEvents: ApplicationEvent[];
  applicationDocuments: ApplicationDocument[];
  payments: Payment[];
  conversations: Conversation[];
  messages: ConversationMessage[];
  scheduledHearings: ScheduledHearing[];
  assistanceRequests: AssistanceRequest[];
  serviceConfig: ServiceConfig;
  /* Court-not-sitting notices (circular JS/2026/012) */
  courtNotices: import("../types").CourtNotice[];
  courtNoticeRecipients: import("../types").CourtNoticeRecipient[];
  /* Automatic hearing reminders (circular JS/2026/012) */
  hearingReminders: import("../types").HearingReminderDelivery[];
  counters: {
    cases: number;
    hearings: number;
    docs: number;
    applications: number;
    payments: number;
    assistance: number;
    courtNotices: number;
  };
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
    { id: "c-supreme", name: "Supreme Court of Ghana", type: "Supreme Court", region: "Greater Accra", district: "Accra", createdAt: iso(410) },
    { id: "c-acc-hi", name: "High Court, Accra", type: "High Court", region: "Greater Accra", district: "Accra Metropolitan", createdAt: iso(400) },
    { id: "c-acc-ci", name: "Circuit Court, Accra", type: "Circuit Court", region: "Greater Accra", district: "Accra Metropolitan", createdAt: iso(400) },
    { id: "c-acc-di", name: "District Court, Adjabeng", type: "District Court", region: "Greater Accra", district: "Accra Metropolitan", createdAt: iso(400) },
    { id: "c-kum-hi", name: "High Court, Kumasi", type: "High Court", region: "Ashanti", district: "Kumasi Metropolitan", createdAt: iso(400) },
    { id: "c-kum-di", name: "District Court, Asokwa", type: "District Court", region: "Ashanti", district: "Kumasi Metropolitan", createdAt: iso(400) },
    { id: "c-kofo-di", name: "District Court, Koforidua", type: "District Court", region: "Eastern", district: "New Juaben", createdAt: iso(400) },
    { id: "c-tema-ci", name: "Circuit Court, Tema", type: "Circuit Court", region: "Greater Accra", district: "Tema Metropolitan", createdAt: iso(400) },
    { id: "c-tam-hi", name: "High Court, Tamale", type: "High Court", region: "Northern", district: "Tamale Metropolitan", createdAt: iso(400) },
    { id: "c-cape-di", name: "District Court, Cape Coast", type: "District Court", region: "Central", district: "Cape Coast Metropolitan", createdAt: iso(400) },
    { id: "c-tak-ci", name: "Circuit Court, Takoradi", type: "Circuit Court", region: "Western", district: "Sekondi-Takoradi Metropolitan", createdAt: iso(400) },
    { id: "c-hofa", name: "Court of Appeal, Accra", type: "Court of Appeal", region: "Greater Accra", district: "Accra Metropolitan", createdAt: iso(400) },
    { id: "c-kum-coa", name: "Court of Appeal, Kumasi", type: "Court of Appeal", region: "Ashanti", district: "Kumasi Metropolitan", createdAt: iso(400) },
  ];

  const profiles: DemoDB["profiles"] = [
    { id: "u-admin", email: "admin@ejustice.demo", fullName: "Akosua Mensah", role: "admin", status: "active", createdAt: iso(300), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-reg-acc", email: "registrar.accra@ejustice.demo", fullName: "Yaw Boateng", role: "registrar", courtId: "c-acc-hi", status: "active", createdAt: iso(280), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-reg-kum", email: "registrar.kumasi@ejustice.demo", fullName: "Abena Ofori", role: "registrar", courtId: "c-kum-hi", status: "active", createdAt: iso(280), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-judge", email: "judge.tetteh@ejustice.demo", fullName: "Justice D. Tetteh", role: "judge", courtId: "c-acc-hi", status: "active", photoUrl: "/images/profiles/judge-male-1.jpg", createdAt: iso(260), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-judge-owusu", email: "judge.owusu@ejustice.demo", fullName: "Justice A. Owusu-Ansah", role: "judge", courtId: "c-kum-hi", status: "active", photoUrl: "/images/profiles/judge-female-1.jpg", createdAt: iso(270), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-judge-torkornoo", email: "judge.torkornoo@ejustice.demo", fullName: "Justice Gertrude Torkornoo", role: "judge", courtId: "c-supreme", status: "active", photoUrl: "/images/profiles/judge-female-2.jpg", createdAt: iso(290), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-judge-tamakloe", email: "judge.tamakloe@ejustice.demo", fullName: "Justice Comfort Tamakloe", role: "judge", courtId: "c-kofo-di", status: "active", photoUrl: "/images/profiles/judge-female-3.jpg", createdAt: iso(265), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-lawyer", email: "counsel.abafo@ejustice.demo", fullName: "Nana A. Abafo (Esq.)", role: "lawyer", status: "active", createdAt: iso(240), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-party-kwame", email: "party.kwame@ejustice.demo", fullName: "Kwame Asare", role: "party", status: "active", createdAt: iso(60), phone: "024 000 0001", passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-party-efua", email: "party.efua@ejustice.demo", fullName: "Efua Darko", role: "party", status: "active", createdAt: iso(45), phone: "055 000 0002", passwordHash: hash(DEMO_PASSWORD) },
    /* Test party for court notice email */
    { id: "u-test-party", email: "mrgem156@gmail.com", fullName: "Test Party (Notice Demo)", role: "party", status: "active", createdAt: iso(30), phone: "024 999 9999", passwordHash: hash(DEMO_PASSWORD) },
    /* eJustice Ghana service staff (§2) — process client applications. */
    { id: "u-staff-1", email: "staff.amankwah@ejustice.demo", fullName: "Kofi Amankwah", role: "staff", status: "active", createdAt: iso(120), phone: "030 222 0101", passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-staff-2", email: "staff.owusu@ejustice.demo", fullName: "Adjoa Owusu", role: "staff", status: "active", createdAt: iso(120), phone: "030 222 0102", passwordHash: hash(DEMO_PASSWORD) },

    /* Court-specific officials — one registrar and one judicial officer per
     * court level. Role stays the shared "registrar"/"judge"; the court's
     * level supplies the title (Justice, Judge, Magistrate). */
    { id: "u-reg-supreme", email: "registrar.supreme@ejustice.demo", fullName: "Nana Yaa Adjei", role: "registrar", courtId: "c-supreme", status: "active", createdAt: iso(250), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-justice-supreme", email: "justice.apea@ejustice.demo", fullName: "Justice Kofi Apea", role: "judge", courtId: "c-supreme", status: "active", createdAt: iso(250), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-reg-appeal", email: "registrar.appeal@ejustice.demo", fullName: "Kwesi Danso", role: "registrar", courtId: "c-hofa", status: "active", createdAt: iso(245), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-justice-appeal", email: "justice.asiedu@ejustice.demo", fullName: "Justice S. Asiedu", role: "judge", courtId: "c-hofa", status: "active", createdAt: iso(245), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-reg-circuit", email: "registrar.circuit@ejustice.demo", fullName: "Adwoa Serwaa", role: "registrar", courtId: "c-acc-ci", status: "active", createdAt: iso(235), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-judge-circuit", email: "judge.circuit@ejustice.demo", fullName: "His Honour K. Mensah", role: "judge", courtId: "c-acc-ci", status: "active", createdAt: iso(235), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-reg-district", email: "registrar.district@ejustice.demo", fullName: "Comfort Addo", role: "registrar", courtId: "c-acc-di", status: "active", createdAt: iso(225), passwordHash: hash(DEMO_PASSWORD) },
    { id: "u-magistrate", email: "magistrate.amoah@ejustice.demo", fullName: "Her Worship E. Amoah", role: "judge", courtId: "c-acc-di", status: "active", createdAt: iso(225), passwordHash: hash(DEMO_PASSWORD) },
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
    /* Test case for court notice email demonstration */
    {
      id: "cs-test-notice",
      reference: "EJ-2026-TEST-001",
      caseType: "civil-debt-recovery",
      courtId: "c-acc-hi",
      title: "Test Case for Court Notice Demonstration",
      status: "accepted",
      parties: [
        { 
          userId: "u-test-party", 
          role: "claimant", 
          fullName: "Test Party (Notice Demo)", 
          isRegistered: true, 
          address: "Test Address, Accra", 
          email: "mrgem156@gmail.com", 
          phone: "024 999 9999" 
        },
        { 
          userId: "", 
          role: "defendant", 
          fullName: "Demo Defendant Ltd", 
          isRegistered: false, 
          address: "Defendant Address, Accra", 
          email: "" 
        },
      ],
      filedById: "u-test-party",
      amountClaimed: 5000,
      description: "Test case for demonstrating court notice system - Circular JS/2026/012 implementation",
      assignedJudgeId: "u-judge",
      createdAt: iso(5, 10),
      updatedAt: iso(5, 10),
    },

    /* Court-level demonstration records: the same dispute travelling from
     * the High Court to the Court of Appeal and on to the Supreme Court,
     * plus Circuit and District Court matters. */
    {
      id: "cs-0003",
      reference: "EJ-2026-000003",
      caseType: "civil-debt-recovery",
      courtId: "c-acc-hi",
      title: "Mensah v. Addo Transport Ltd (demo)",
      status: "accepted",
      parties: [
        { userId: "u-party-kwame", role: "claimant", fullName: "Kwame Asare", isRegistered: true, address: "12 Ring Road East, Osu, Accra", email: "party.kwame@ejustice.demo", phone: "024 000 0001", servedAt: iso(18), serviceMethod: "personal" },
        { userId: "", role: "defendant", fullName: "Addo Transport Ltd (demo)", isRegistered: false, address: "Industrial Area, Accra", email: "" },
      ],
      filedById: "u-party-kwame",
      amountClaimed: 120000,
      description:
        "DEMO DATA — Claim for loss and damage arising from a road traffic collision. The High Court entered judgment for the claimant; the defendant appealed and the appeal is now before the Court of Appeal.",
      assignedJudgeId: "u-judge",
      createdAt: iso(90, 10),
      updatedAt: iso(30, 9),
    },
    {
      id: "cs-0004",
      reference: "EJ-2026-000004",
      caseType: "civil-debt-recovery",
      courtId: "c-hofa",
      title: "Appeal — Mensah v. Addo Transport Ltd (demo)",
      status: "accepted",
      parties: [
        { userId: "u-party-kwame", role: "claimant", fullName: "Kwame Asare", isRegistered: true, address: "12 Ring Road East, Osu, Accra", email: "party.kwame@ejustice.demo", phone: "024 000 0001" },
        { userId: "", role: "defendant", fullName: "Addo Transport Ltd (demo)", isRegistered: false, address: "Industrial Area, Accra", email: "" },
      ],
      filedById: "u-party-kwame",
      amountClaimed: 120000,
      description:
        "DEMO DATA — Appeal from the judgment of the High Court, Accra in EJ-2026-000003. Grounds of appeal and the record of proceedings are on file.",
      assignedJudgeId: "u-justice-appeal",
      appealOfCaseId: "cs-0003",
      createdAt: iso(45, 9),
      updatedAt: iso(20, 10),
    },
    {
      id: "cs-0005",
      reference: "EJ-2026-000005",
      caseType: "civil-debt-recovery",
      courtId: "c-supreme",
      title: "Further appeal — Mensah v. Addo Transport Ltd (demo)",
      status: "accepted",
      parties: [
        { userId: "u-party-kwame", role: "claimant", fullName: "Kwame Asare", isRegistered: true, address: "12 Ring Road East, Osu, Accra", email: "party.kwame@ejustice.demo", phone: "024 000 0001" },
        { userId: "", role: "defendant", fullName: "Addo Transport Ltd (demo)", isRegistered: false, address: "Industrial Area, Accra", email: "" },
      ],
      filedById: "u-party-kwame",
      amountClaimed: 120000,
      description:
        "DEMO DATA — Further appeal from the Court of Appeal in EJ-2026-000004. Leave to appeal was granted; the matter awaits listing before the Supreme Court.",
      assignedJudgeId: "u-justice-supreme",
      appealOfCaseId: "cs-0004",
      createdAt: iso(18, 11),
      updatedAt: iso(6, 9),
    },
    {
      id: "cs-0006",
      reference: "EJ-2026-000006",
      caseType: "civil-debt-recovery",
      courtId: "c-acc-ci",
      title: "Boateng v. Ghana Cargo Co. (demo)",
      status: "accepted",
      parties: [
        { userId: "u-party-efua", role: "claimant", fullName: "Efua Darko", isRegistered: true, address: "8 Harper Road, Adum, Kumasi", email: "party.efua@ejustice.demo", phone: "055 000 0002" },
        { userId: "", role: "defendant", fullName: "Ghana Cargo Co. (demo)", isRegistered: false, address: "Tema Harbour Area", email: "" },
      ],
      filedById: "u-party-efua",
      amountClaimed: 45000,
      description:
        "DEMO DATA — Circuit Court claim for unpaid cargo handling charges and interest. Directions have been given and the matter is listed for trial.",
      assignedJudgeId: "u-judge-circuit",
      createdAt: iso(35, 10),
      updatedAt: iso(12, 9),
    },
    {
      id: "cs-0007",
      reference: "EJ-2026-000007",
      caseType: "civil-debt-recovery",
      courtId: "c-acc-di",
      title: "Recovery of possession — Adum shop (demo)",
      status: "accepted",
      parties: [
        { userId: "u-party-efua", role: "claimant", fullName: "Efua Darko", isRegistered: true, address: "8 Harper Road, Adum, Kumasi", email: "party.efua@ejustice.demo", phone: "055 000 0002" },
        { userId: "", role: "defendant", fullName: "Yaw Osei (demo)", isRegistered: false, address: "8 Harper Road, Adum, Kumasi", email: "" },
      ],
      filedById: "u-party-efua",
      amountClaimed: 7200,
      description:
        "DEMO DATA — Magistrate Court claim for recovery of possession of a commercial unit and six months of rent arrears.",
      assignedJudgeId: "u-magistrate",
      createdAt: iso(25, 9),
      updatedAt: iso(8, 10),
    },
  ];

  const caseEvents: CaseEvent[] = [
    { id: "e-1", caseId: "cs-0001", type: "filed", label: "Filing submitted", detail: "Civil claim — debt recovery submitted for registrar review.", actorId: "u-party-kwame", actorLabel: "Kwame Asare", at: iso(9, 10) },
    { id: "e-2", caseId: "cs-0002", type: "filed", label: "Filing submitted", detail: "Civil claim — debt recovery submitted for registrar review.", actorId: "u-party-efua", actorLabel: "Efua Darko", at: iso(20, 11) },
    { id: "e-3", caseId: "cs-0002", type: "accepted", label: "Case accepted", detail: "Filing accepted after registrar review.", actorId: "u-reg-kum", actorLabel: "Abena Ofori (Registrar)", at: iso(16, 9) },
    { id: "e-4", caseId: "cs-0003", type: "accepted", label: "Case accepted", detail: "Filing accepted and listed before the High Court.", actorId: "u-reg-acc", actorLabel: "Yaw Boateng (Registrar)", at: iso(86, 11) },
    { id: "e-5", caseId: "cs-0003", type: "assigned", label: "Judicial assignment", detail: "Assigned to Justice D. Tetteh.", actorId: "u-reg-acc", actorLabel: "Yaw Boateng (Registrar)", at: iso(85, 9) },
    { id: "e-6", caseId: "cs-0004", type: "filed", label: "Appeal lodged", detail: "Appeal entered from the High Court judgment in EJ-2026-000003.", actorId: "u-party-kwame", actorLabel: "Kwame Asare", at: iso(45, 9) },
    { id: "e-7", caseId: "cs-0004", type: "accepted", label: "Appeal accepted", detail: "The record was confirmed and the appeal listed.", actorId: "u-reg-appeal", actorLabel: "Kwesi Danso (Registrar)", at: iso(40, 10) },
    { id: "e-8", caseId: "cs-0005", type: "appeal_linked", label: "Further appeal recorded", detail: "Leave granted; further appeal linked to EJ-2026-000004.", actorId: "u-reg-supreme", actorLabel: "Nana Yaa Adjei (Registrar)", at: iso(18, 11) },
    { id: "e-9", caseId: "cs-0006", type: "accepted", label: "Case accepted", detail: "Circuit Court filing accepted.", actorId: "u-reg-circuit", actorLabel: "Adwoa Serwaa (Registrar)", at: iso(30, 10) },
    { id: "e-10", caseId: "cs-0007", type: "accepted", label: "Case accepted", detail: "Magistrate Court filing accepted.", actorId: "u-reg-district", actorLabel: "Comfort Addo (Registrar)", at: iso(22, 9) },
  ];

  const hearings: Hearing[] = [
    /* Test hearing for court notice with real email */
    {
      id: "h-test-notice",
      caseId: "cs-test-notice",
      courtId: "c-acc-hi",
      startsAt: isoFuture(1, 10), // Tomorrow at 10 AM
      durationMinutes: 90,
      type: "directions",
      status: "scheduled",
      location: "Court 1, High Court, Accra",
      note: "Test hearing for court notice demonstration",
      isPublic: false,
      createdAt: iso(5),
      updatedAt: iso(5),
    },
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
      isPublic: false,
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
    /* One sitting per court level, so every court dashboard and cause
     * list has live data to display. */
    {
      id: "h-3",
      caseId: "cs-0004",
      courtId: "c-hofa",
      startsAt: isoFuture(4, 10),
      durationMinutes: 90,
      type: "mention",
      status: "scheduled",
      location: "Court 1, Court of Appeal, Accra",
      note: "Settlement of the record of appeal.",
      isPublic: false,
      createdAt: iso(12),
      updatedAt: iso(12),
    },
    {
      id: "h-4",
      caseId: "cs-0005",
      courtId: "c-supreme",
      startsAt: isoFuture(21, 9),
      durationMinutes: 120,
      type: "directions",
      status: "scheduled",
      location: "Supreme Court, Accra",
      note: "Directions for the further appeal.",
      isPublic: false,
      createdAt: iso(6),
      updatedAt: iso(6),
    },
    {
      id: "h-5",
      caseId: "cs-0006",
      courtId: "c-acc-ci",
      startsAt: isoFuture(9, 9),
      durationMinutes: 180,
      type: "trial",
      status: "scheduled",
      location: "Court 2, Circuit Court, Accra",
      isPublic: false,
      createdAt: iso(12),
      updatedAt: iso(12),
    },
    {
      id: "h-6",
      caseId: "cs-0007",
      courtId: "c-acc-di",
      startsAt: isoFuture(3, 9),
      durationMinutes: 60,
      type: "mention",
      status: "scheduled",
      location: "Court 1, District Court, Adjabeng",
      note: "Mention — parties to attend with the tenancy agreement.",
      isPublic: false,
      createdAt: iso(8),
      updatedAt: iso(8),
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
      bio: "Litigation practice focused on commercial disputes and debt recovery before the High Court. Regular advocate in case-management conferences and arbitration.",
      qualifications: ["LLB (University of Ghana)", "BL (Ghana School of Law)", "Member, Ghana Bar Association"],
      experienceYears: 17,
      contactAddress: "Suite 4, Lodge Blocks, Adabraka, Accra",
      featuredUntil: isoFuture(21),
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
      title: "GhaLII — Ghana Legal Information Institute",
      description:
        "Free public access to Ghanaian legislation, judgments and gazettes, maintained by Laws.Africa.",
      url: "https://ghalii.org/",
      category: "law",
      approved: true,
      createdAt: iso(30),
    },
    {
      id: "r-3",
      title: "Ghana Bar Association — Lawyer Locator",
      description:
        "Official tool for finding lawyers and chambers in good standing with the Ghana Bar Association.",
      url: "https://locator.ghanabar.org/lawyers",
      category: "guide",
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
      approved: false,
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
      approved: false,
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
      approved: false,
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

  /* ================================================================ */
  /* Services platform (v2 MVP) seed.                                  */
  /*                                                                  */
  /* IMPORTANT — statutory fees: the values below are placeholders     */
  /* for exercising the platform. The official court filing fees and   */
  /* final case categories come from the organisation's approved fee   */
  /* schedule and are configured by administrators (§4).              */
  /* ================================================================ */

  const caseTypes: CaseTypeConfig[] = [
    {
      id: "civil-debt-recovery",
      name: "Civil claim — debt recovery",
      category: "Civil",
      description: "Recovery of unpaid debts, invoices or loans through a civil action.",
      applicableCourt: "High Court / District Court (based on value)",
      statutoryFee: 250,
      serviceCharge: 350,
      requiredDocuments: ["Contract or invoice", "Proof of debt (statement of account)", "Demand letter served on the debtor"],
      requiredInfo: [
        { key: "debtAmount", label: "Amount owed (GH₵)", type: "number", required: true },
        { key: "debtOrigin", label: "How did the debt arise?", type: "textarea", required: true },
        { key: "lastPaymentDate", label: "Date of last payment (if any)", type: "text", required: false },
      ],
      active: true,
      createdAt: iso(300),
      updatedAt: iso(20),
    },
    {
      id: "landlord-possession",
      name: "Landlord & tenant — recovery of possession",
      category: "Land & property",
      description: "Recovery of possession of premises from a tenant, including rent arrears claims.",
      applicableCourt: "District Court",
      statutoryFee: 150,
      serviceCharge: 350,
      requiredDocuments: ["Tenancy agreement", "Rent demand notices", "Proof of ownership"],
      requiredInfo: [
        { key: "premisesAddress", label: "Address of the premises", type: "textarea", required: true },
        { key: "arrearsMonths", label: "Months of arrears", type: "number", required: false },
        { key: "noticeServed", label: "Was a notice to quit served? Give the date and method.", type: "textarea", required: true },
      ],
      active: true,
      createdAt: iso(300),
      updatedAt: iso(20),
    },
    {
      id: "divorce-petition",
      name: "Divorce petition",
      category: "Family",
      description: "Filing of a divorce petition on the ground that the marriage has broken down beyond reconciliation.",
      applicableCourt: "High Court",
      statutoryFee: 400,
      serviceCharge: 450,
      requiredDocuments: ["Marriage certificate", "Evidence in support of the petition", "Details of children of the marriage"],
      requiredInfo: [
        { key: "marriageDate", label: "Date and place of marriage", type: "text", required: true },
        { key: "childrenDetails", label: "Children of the marriage (names and ages)", type: "textarea", required: false },
        { key: "groundSummary", label: "Briefly state how the marriage has broken down.", type: "textarea", required: true },
      ],
      active: true,
      createdAt: iso(300),
      updatedAt: iso(20),
    },
    {
      id: "probate-letters",
      name: "Probate / letters of administration",
      category: "Wills & estates",
      description: "Application for probate of a will or letters of administration for an intestate estate.",
      applicableCourt: "High Court",
      statutoryFee: 500,
      serviceCharge: 450,
      requiredDocuments: ["Death certificate", "Original will (for probate)", "List of assets and liabilities", "Consent of next of kin"],
      requiredInfo: [
        { key: "deceasedName", label: "Full name of the deceased", type: "text", required: true },
        { key: "dateOfDeath", label: "Date of death", type: "text", required: true },
        { key: "estateSummary", label: "Briefly list the main assets of the estate.", type: "textarea", required: true },
      ],
      active: true,
      createdAt: iso(300),
      updatedAt: iso(20),
    },
    {
      id: "defamation-claim",
      name: "Defamation claim",
      category: "Civil",
      description: "Civil claim for defamation (libel or slander) and general damages.",
      applicableCourt: "High Court",
      statutoryFee: 300,
      serviceCharge: 400,
      requiredDocuments: ["Copy of the publication or recording", "Witness details"],
      requiredInfo: [
        { key: "publicationDetails", label: "Where and when was the statement published?", type: "textarea", required: true },
        { key: "harmSummary", label: "How has the statement harmed you?", type: "textarea", required: true },
      ],
      active: true,
      createdAt: iso(300),
      updatedAt: iso(20),
    },
  ];

  const applications: CaseApplication[] = [
    {
      id: "ap-0001",
      reference: "EGA-2026-000001",
      caseTypeId: "civil-debt-recovery",
      courtId: "c-acc-hi",
      applicantId: "u-party-kwame",
      applicantName: "Kwame Asare",
      applicantEmail: "party.kwame@ejustice.demo",
      applicantPhone: "024 000 0001",
      applicantAddress: "12 Ring Road East, Osu, Accra",
      opposingParty: { fullName: "Brightline Supplies Ltd (demo)", address: "44 Spintex Road, Accra" },
      title: "Recovery of unpaid invoice — Brightline Supplies (demo)",
      description:
        "DEMO DATA — The applicant supplied goods to the respondent under invoice INV-2026-041 and requests eJustice Ghana to file a debt recovery claim for GH₵ 18,500 plus interest.",
      extraInfo: { debtAmount: "18500", debtOrigin: "Goods supplied in January 2026 under invoice INV-2026-041; payment was due within 30 days.", lastPaymentDate: "" },
      stage: "under_review",
      paymentStatus: "unpaid",
      staffNotes: "Verify the demand letter date before drafting the writ.",
      createdAt: iso(4, 10),
      updatedAt: iso(3, 11),
    },
    {
      id: "ap-0002",
      reference: "EGA-2026-000002",
      caseTypeId: "landlord-possession",
      courtId: "c-kum-di",
      applicantId: "u-party-efua",
      applicantName: "Efua Darko",
      applicantEmail: "party.efua@ejustice.demo",
      applicantPhone: "055 000 0002",
      applicantAddress: "8 Harper Road, Adum, Kumasi",
      opposingParty: { fullName: "Yaw Osei (demo)", address: "8 Harper Road, Adum, Kumasi" },
      title: "Recovery of possession — Adum commercial unit (demo)",
      description:
        "DEMO DATA — The applicant seeks recovery of possession of a commercial unit after six months of unpaid rent and the expiry of the notice to quit.",
      extraInfo: { premisesAddress: "Shop 3, Adum commercial row, Harper Road, Kumasi", arrearsMonths: "6", noticeServed: "Notice to quit served personally on 2 February 2026." },
      stage: "processing",
      paymentStatus: "paid",
      assignedStaffId: "u-staff-1",
      courtName: "District Court, Asokwa",
      createdAt: iso(14, 9),
      updatedAt: iso(2, 15),
    },
  ];

  const applicationEvents: ApplicationEvent[] = [
    { id: "ae-1", applicationId: "ap-0001", type: "submitted", label: "Application submitted", detail: "Application submitted online; awaiting review by eJustice Ghana staff.", actorId: "u-party-kwame", actorLabel: "Kwame Asare", visibleToClient: true, at: iso(4, 10) },
    { id: "ae-2", applicationId: "ap-0001", type: "status_changed", label: "Under review", detail: "Application is being reviewed by our case processing team.", actorId: "u-staff-1", actorLabel: "Kofi Amankwah (eJustice Staff)", visibleToClient: true, at: iso(3, 11) },
    { id: "ae-3", applicationId: "ap-0002", type: "submitted", label: "Application submitted", detail: "Application submitted online; awaiting review by eJustice Ghana staff.", actorId: "u-party-efua", actorLabel: "Efua Darko", visibleToClient: true, at: iso(14, 9) },
    { id: "ae-4", applicationId: "ap-0002", type: "payment", label: "Payment received", detail: "Filing fees paid via PayBay — GH₵ 500.00.", actorLabel: "System", visibleToClient: true, at: iso(13, 12) },
    { id: "ae-5", applicationId: "ap-0002", type: "status_changed", label: "Processing", detail: "Payment verified; the court filing is being prepared.", actorId: "u-staff-1", actorLabel: "Kofi Amankwah (eJustice Staff)", visibleToClient: true, at: iso(10, 9) },
  ];

  const payments: Payment[] = [
    {
      id: "pay-0001",
      reference: "EGP-2026-000001",
      purpose: "case_filing",
      linkedId: "ap-0002",
      caseTypeId: "landlord-possession",
      payerId: "u-party-efua",
      payerName: "Efua Darko",
      payerEmail: "party.efua@ejustice.demo",
      statutoryFee: 150,
      serviceCharge: 350,
      total: 500,
      method: "paybay",
      status: "paid",
      paybayReference: "PBY-SBX-000241",
      receiptNumber: "RCP-2026-000001",
      paidAt: iso(13, 12),
      verifiedById: "u-staff-1",
      verifiedByName: "Kofi Amankwah",
      verifiedAt: iso(13, 14),
      createdAt: iso(13, 12),
      updatedAt: iso(13, 14),
    },
  ];

  const conversations: Conversation[] = [
    {
      id: "cv-1",
      context: "application",
      contextRef: "ap-0002",
      contextLabel: "EGA-2026-000002 — Recovery of possession (demo)",
      subject: "Your application EGA-2026-000002",
      clientId: "u-party-efua",
      clientName: "Efua Darko",
      staffId: "u-staff-1",
      staffName: "Kofi Amankwah",
      status: "open",
      lastMessageAt: iso(2, 16),
      createdAt: iso(13, 15),
    },
  ];

  const messages: ConversationMessage[] = [
    { id: "msg-1", conversationId: "cv-1", senderId: "u-staff-1", senderName: "Kofi Amankwah", senderRole: "staff", body: "Good afternoon. Your filing fee has been received and the writ is being prepared for the District Court, Asokwa. We will update you once it is filed.", reads: { "u-party-efua": iso(2, 16) }, createdAt: iso(2, 15) },
    { id: "msg-2", conversationId: "cv-1", senderId: "u-party-efua", senderName: "Efua Darko", senderRole: "party", body: "Thank you. Please confirm the certified copy will also be delivered to my address in Adum.", reads: { "u-staff-1": iso(2, 17) }, createdAt: iso(2, 16) },
  ];

  const scheduledHearings: ScheduledHearing[] = [
    {
      id: "sh-1",
      courtId: "c-acc-hi",
      courtName: "High Court, Accra",
      region: "Greater Accra",
      location: "Court 4, High Court, Accra",
      caseRef: "Suit No. HC/1234/2026 (demo)",
      caseTitle: "Mensah v. Adjei Transport (demo)",
      hearingType: "Case management conference",
      scheduledAt: isoFuture(5, 9),
      status: "scheduled",
      source: "High Court Registry, Accra",
      note: "DEMO DATA — parties or counsel to appear in person.",
      published: false,
      addedById: "u-staff-1",
      addedByName: "Kofi Amankwah",
      createdAt: iso(2, 10),
      updatedAt: iso(2, 10),
    },
    {
      id: "sh-2",
      courtId: "c-kum-hi",
      courtName: "High Court, Kumasi",
      region: "Ashanti",
      location: "Court 2, High Court, Kumasi",
      hearingType: "Mentioning of cases",
      scheduledAt: isoFuture(7, 9),
      status: "scheduled",
      source: "High Court Registry, Kumasi",
      published: false,
      addedById: "u-staff-2",
      addedByName: "Adjoa Owusu",
      createdAt: iso(1, 10),
      updatedAt: iso(1, 10),
    },
    {
      id: "sh-3",
      courtId: "c-acc-ci",
      courtName: "Circuit Court, Accra",
      region: "Greater Accra",
      location: "Circuit Court, Accra",
      caseRef: "Suit No. CC/567/2026 (demo)",
      caseTitle: "Republic v. Boateng (demo)",
      hearingType: "Trial",
      scheduledAt: isoFuture(10, 10),
      status: "scheduled",
      source: "Circuit Court Registry, Accra",
      note: "DEMO DATA — criminal trial proceedings.",
      published: false,
      addedById: "u-staff-1",
      addedByName: "Kofi Amankwah",
      createdAt: iso(3, 10),
      updatedAt: iso(3, 10),
    },
    {
      id: "sh-4",
      courtId: "c-hofa",
      courtName: "Court of Appeal, Accra",
      region: "Greater Accra",
      location: "Court 1, Court of Appeal, Accra",
      caseRef: "Suit No. CA/089/2026 (demo)",
      caseTitle: "Mensah v. Addo Transport Ltd (demo)",
      hearingType: "Settlement of record",
      scheduledAt: isoFuture(4, 10),
      status: "scheduled",
      source: "Court of Appeal Registry, Accra",
      note: "DEMO DATA — appeal record settlement.",
      published: false,
      addedById: "u-reg-appeal",
      addedByName: "Kwesi Danso",
      createdAt: iso(6, 9),
      updatedAt: iso(6, 9),
    },
    {
      id: "sh-5",
      courtId: "c-acc-di",
      courtName: "District Court, Adjabeng",
      region: "Greater Accra",
      location: "Court 1, District Court, Adjabeng",
      caseRef: "Suit No. DC/441/2026 (demo)",
      caseTitle: "Darko v. Osei (demo)",
      hearingType: "Mention",
      scheduledAt: isoFuture(3, 9),
      status: "scheduled",
      source: "District Court Registry, Adjabeng",
      note: "DEMO DATA — Magistrate Court mention.",
      published: false,
      addedById: "u-reg-district",
      addedByName: "Comfort Addo",
      createdAt: iso(5, 9),
      updatedAt: iso(5, 9),
    },
  ];

  const assistanceRequests: AssistanceRequest[] = [
    {
      id: "asr-1",
      reference: "ASR-2026-000001",
      clientId: "u-party-kwame",
      clientName: "Kwame Asare",
      clientEmail: "party.kwame@ejustice.demo",
      clientPhone: "024 000 0001",
      areaOfPractice: "Land & property",
      region: "Greater Accra",
      description:
        "DEMO DATA — I need a lawyer to review a land purchase agreement and advise on the registration process before completion.",
      urgency: "normal",
      stage: "under_review",
      serviceCharge: 300,
      paymentStatus: "unpaid",
      createdAt: iso(3, 10),
      updatedAt: iso(3, 11),
    },
  ];

  const serviceConfig: ServiceConfig = {
    id: "default",
    assistanceServiceCharge: 300,
    featuredLawyerPrice: 250,
    featuredDurationDays: 30,
    updatedAt: iso(30),
  };

  return {
    profiles,
    courts,
    cases,
    caseEvents,
    documents: [],
    hearings,
    notifications: [
      { id: "n-1", userId: "u-party-efua", title: "Hearing scheduled", body: "A directions hearing has been scheduled for your case EJ-2026-000002.", link: "/portal/cases/cs-0002", readAt: null, createdAt: iso(15) },
      { id: "n-2", userId: "u-party-efua", title: "Message from eJustice staff", body: "Kofi Amankwah replied about your application EGA-2026-000002.", link: "/portal/messages/cv-1", readAt: null, createdAt: iso(2, 15) },
      { id: "n-3", userId: "u-reg-supreme", title: "Appeal listed", body: "EJ-2026-000005 (further appeal) is listed for directions.", link: "/portal/cases/cs-0005", readAt: null, createdAt: iso(6, 9) },
      { id: "n-4", userId: "u-reg-appeal", title: "Record of appeal confirmed", body: "The record in EJ-2026-000004 is ready for settlement.", link: "/portal/cases/cs-0004", readAt: null, createdAt: iso(12, 10) },
      { id: "n-5", userId: "u-reg-district", title: "Mention listed", body: "EJ-2026-000007 is listed for mention before the Magistrate Court.", link: "/portal/cases/cs-0007", readAt: null, createdAt: iso(8, 9) },
      { id: "n-6", userId: "u-reg-circuit", title: "Trial listed", body: "EJ-2026-000006 is listed for trial at the Circuit Court, Accra.", link: "/portal/cases/cs-0006", readAt: null, createdAt: iso(12, 9) },
    ],
    auditEvents,
    lawyers,
    resources,
    invitations,
    drafts: [],
    judgments,
    caseTypes,
    applications,
    applicationEvents,
    applicationDocuments: [],
    payments,
    conversations,
    messages,
    scheduledHearings,
    assistanceRequests,
    serviceConfig,
    courtNotices: [],
    courtNoticeRecipients: [],
    hearingReminders: [],
    counters: { cases: 7, hearings: 6, docs: 0, applications: 2, payments: 1, assistance: 1, courtNotices: 0 },
  };
}

import { createHash } from "crypto";
import { DEMO_PASSWORD } from "../constants";
export function hash(pw: string): string {
  return createHash("sha256").update(`ejustice-demo:${pw}`).digest("hex");
}
