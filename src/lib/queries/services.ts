/**
 * Server-side queries for the services platform (v2 MVP) — case
 * applications, payments, messaging, hearing schedules, assistance
 * requests and case-type/fee configuration. All reads go through the
 * demo store today and map 1:1 to the Supabase tables in migration
 * `0010_services.sql` at cutover.
 */
import "server-only";
import { cache } from "react";
import { getDB } from "../demo/store";
import type { DemoDB } from "../demo/seed";
import type {
  ApplicationDocument,
  ApplicationEvent,
  AssistanceRequest,
  CaseApplication,
  CaseTypeConfig,
  Conversation,
  ConversationMessage,
  Court,
  DeliveryRecord,
  LawyerListing,
  Payment,
  Profile,
  ScheduledHearing,
  ServiceConfig,
} from "../types";
import {
  canViewApplication,
  canViewAssistanceRequest,
} from "../permissions";

/* ------------------------------------------------------------------ */
/* Case types & fees (§4)                                              */

export const listCaseTypes = cache((activeOnly = true): CaseTypeConfig[] => {
  const rows = [...getDB().caseTypes];
  return rows
    .filter((t) => (activeOnly ? t.active : true))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
});

export const getCaseType = cache((id: string): CaseTypeConfig | undefined =>
  getDB().caseTypes.find((t) => t.id === id),
);

export const getServiceConfig = cache((): ServiceConfig => {
  const db = getDB();
  return (
    db.serviceConfig ?? {
      id: "default",
      assistanceServiceCharge: 0,
      featuredLawyerPrice: 0,
      featuredDurationDays: 30,
      updatedAt: new Date().toISOString(),
    }
  );
});

/* ------------------------------------------------------------------ */
/* Case applications (§1–§3)                                           */

export interface ApplicationRow {
  application: CaseApplication;
  caseType?: CaseTypeConfig;
  court?: Court;
  assignedStaffName?: string;
}

export const listApplicationsForUser = cache(
  (userId: string): ApplicationRow[] => {
    const db = getDB();
    return db.applications
      .filter((a) => a.applicantId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((application) => ({
        application,
        caseType: db.caseTypes.find((t) => t.id === application.caseTypeId),
        court: application.courtId ? db.courts.find((c) => c.id === application.courtId) : undefined,
        assignedStaffName: db.profiles.find((p) => p.id === application.assignedStaffId)?.fullName,
      }));
  },
);

export interface ApplicationFilters {
  stage?: string;
  paymentStatus?: string;
  caseTypeId?: string;
  assignedStaffId?: string;
  q?: string;
}

/** Staff/admin processing queue. */
export const listAllApplications = cache(
  (f: ApplicationFilters = {}): ApplicationRow[] => {
    const db = getDB();
    let rows = [...db.applications];
    if (f.stage) rows = rows.filter((a) => a.stage === f.stage);
    if (f.paymentStatus) rows = rows.filter((a) => a.paymentStatus === f.paymentStatus);
    if (f.caseTypeId) rows = rows.filter((a) => a.caseTypeId === f.caseTypeId);
    if (f.assignedStaffId) rows = rows.filter((a) => a.assignedStaffId === f.assignedStaffId);
    if (f.q) {
      const q = f.q.toLowerCase();
      rows = rows.filter(
        (a) =>
          a.reference.toLowerCase().includes(q) ||
          a.applicantName.toLowerCase().includes(q) ||
          a.title.toLowerCase().includes(q),
      );
    }
    return rows
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((application) => ({
        application,
        caseType: db.caseTypes.find((t) => t.id === application.caseTypeId),
        court: application.courtId ? db.courts.find((c) => c.id === application.courtId) : undefined,
        assignedStaffName: db.profiles.find((p) => p.id === application.assignedStaffId)?.fullName,
      }));
  },
);

export const getApplicationById = cache((idOrRef: string): CaseApplication | undefined => {
  const db = getDB();
  return (
    db.applications.find((a) => a.id === idOrRef) ??
    db.applications.find((a) => a.reference === idOrRef)
  );
});

export interface ApplicationView {
  application: CaseApplication;
  caseType?: CaseTypeConfig;
  court?: Court;
  events: ApplicationEvent[];
  documents: ApplicationDocument[];
  payments: Payment[];
  deliveries: DeliveryRecord[];
  assignedStaff?: Profile;
}

/** Permission-checked full application view. */
export const getApplicationView = cache(
  (user: Profile, idOrRef: string): ApplicationView | null => {
    const db = getDB();
    const application = getApplicationById(idOrRef);
    if (!application || !canViewApplication(user, application)) return null;
    return {
      application,
      caseType: db.caseTypes.find((t) => t.id === application.caseTypeId),
      court: application.courtId ? db.courts.find((c) => c.id === application.courtId) : undefined,
      events: db.applicationEvents
        .filter((e) => e.applicationId === application.id && e.visibleToClient)
        .sort((a, b) => b.at.localeCompare(a.at)),
      documents: db.applicationDocuments
        .filter((d) => d.applicationId === application.id)
        .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)),
      payments: db.payments
        .filter((p) => p.linkedId === application.id && p.purpose === "case_filing")
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      deliveries: (application.delivery ?? [])
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      assignedStaff: application.assignedStaffId
        ? db.profiles.find((p) => p.id === application.assignedStaffId)
        : undefined,
    };
  },
);

/** Staff workspace view — includes internal (non-client) events. */
export const getApplicationStaffView = cache(
  (idOrRef: string): ApplicationView | null => {
    const db = getDB();
    const application = getApplicationById(idOrRef);
    if (!application) return null;
    return {
      application,
      caseType: db.caseTypes.find((t) => t.id === application.caseTypeId),
      court: application.courtId ? db.courts.find((c) => c.id === application.courtId) : undefined,
      events: db.applicationEvents
        .filter((e) => e.applicationId === application.id)
        .sort((a, b) => b.at.localeCompare(a.at)),
      documents: db.applicationDocuments
        .filter((d) => d.applicationId === application.id)
        .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)),
      payments: db.payments
        .filter((p) => p.linkedId === application.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      deliveries: (application.delivery ?? [])
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      assignedStaff: application.assignedStaffId
        ? db.profiles.find((p) => p.id === application.assignedStaffId)
        : undefined,
    };
  },
);

export const listStaffProfiles = cache((): Profile[] =>
  getDB()
    .profiles.filter((p) => (p.role === "staff" || p.role === "admin") && p.status === "active")
    .sort((a, b) => a.fullName.localeCompare(b.fullName)),
);

export const applicationMetrics = cache(() => {
  const db = getDB();
  const byStage = (stage: string) => db.applications.filter((a) => a.stage === stage).length;
  return {
    total: db.applications.length,
    submitted: byStage("submitted"),
    underReview: byStage("under_review"),
    awaitingInfo: byStage("awaiting_info"),
    processing: byStage("processing"),
    submittedToCourt: byStage("submitted_to_court"),
    completed: byStage("completed"),
    rejected: byStage("rejected"),
    unpaid: db.applications.filter((a) => a.paymentStatus === "unpaid" && a.stage !== "rejected" && a.stage !== "completed").length,
    pendingVerification: db.applications.filter((a) => a.paymentStatus === "pending").length,
  };
});

/* ------------------------------------------------------------------ */
/* Payments (§5)                                                       */

export const listPayments = cache(
  (f: { payerId?: string; purpose?: string; status?: string; linkedId?: string } = {}): Payment[] => {
    let rows = [...getDB().payments];
    if (f.payerId) rows = rows.filter((p) => p.payerId === f.payerId);
    if (f.purpose) rows = rows.filter((p) => p.purpose === f.purpose);
    if (f.status) rows = rows.filter((p) => p.status === f.status);
    if (f.linkedId) rows = rows.filter((p) => p.linkedId === f.linkedId);
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
);

export const getPayment = cache((id: string): Payment | undefined =>
  getDB().payments.find((p) => p.id === id || p.reference === id),
);

export const paymentMetrics = cache(() => {
  const db = getDB();
  const paid = db.payments.filter((p) => p.status === "paid");
  return {
    totalCollected: paid.reduce((sum, p) => sum + p.total, 0),
    statutoryCollected: paid.reduce((sum, p) => sum + p.statutoryFee, 0),
    serviceCollected: paid.reduce((sum, p) => sum + p.serviceCharge, 0),
    pending: db.payments.filter((p) => p.status === "pending").length,
    awaitingVerification: db.payments.filter((p) => p.status === "paid" && !p.verifiedAt).length,
    count: db.payments.length,
  };
});

/* ------------------------------------------------------------------ */
/* Messaging (§3, §10)                                                 */

export interface ConversationRow {
  conversation: Conversation;
  lastMessage?: ConversationMessage;
  unread: number;
}

/** Conversations visible to a user, newest activity first. */
export const listConversationsForUser = cache((user: Profile): ConversationRow[] => {
  const db = getDB();
  return db.conversations
    .filter((c) => {
      if (user.role === "staff" || user.role === "admin") {
        // Support inbox: staff/admin conversations — assigned to the user,
        // or unassigned and waiting for pickup. Lawyer contexts stay with
        // the lawyer and their client.
        if (c.lawyerId) return c.lawyerId === user.id;
        return user.role === "admin" || c.staffId === user.id || !c.staffId;
      }
      return c.clientId === user.id || c.lawyerId === user.id;
    })
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))
    .map((conversation) => {
      const msgs = db.messages.filter((m) => m.conversationId === conversation.id);
      const lastMessage = msgs.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).at(-1);
      const unread = msgs.filter(
        (m) => m.senderId !== user.id && !(user.id in (m.reads ?? {})),
      ).length;
      return { conversation, lastMessage, unread };
    });
});

export const getConversation = cache(
  (user: Profile, id: string): { conversation: Conversation; messages: ConversationMessage[] } | null => {
    const db = getDB();
    const conversation = db.conversations.find((c) => c.id === id);
    if (!conversation) return null;
    const isParticipant =
      conversation.clientId === user.id ||
      conversation.lawyerId === user.id ||
      conversation.staffId === user.id ||
      user.role === "admin" ||
      (user.role === "staff" && !conversation.lawyerId);
    if (!isParticipant) return null;
    return {
      conversation,
      messages: db.messages
        .filter((m) => m.conversationId === id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    };
  },
);

export const unreadMessageCount = cache((userId: string): number => {
  const db = getDB();
  const mine = db.conversations.filter(
    (c) => c.clientId === userId || c.lawyerId === userId || c.staffId === userId,
  );
  let count = 0;
  for (const c of mine) {
    count += db.messages.filter(
      (m) => m.conversationId === c.id && m.senderId !== userId && !(userId in (m.reads ?? {})),
    ).length;
  }
  return count;
});

/* ------------------------------------------------------------------ */
/* Hearing schedules (§6)                                              */

export const listPublishedScheduledHearings = cache(
  (f: { courtId?: string; region?: string; q?: string } = {}): (ScheduledHearing & { court?: Court })[] => {
    const db = getDB();
    const now = new Date().toISOString();
    let rows = db.scheduledHearings.filter(
      (h) => h.published && h.status === "scheduled" && h.scheduledAt >= now,
    );
    if (f.courtId) rows = rows.filter((h) => h.courtId === f.courtId);
    if (f.region) rows = rows.filter((h) => h.region === f.region);
    if (f.q) {
      const q = f.q.toLowerCase();
      rows = rows.filter(
        (h) =>
          (h.caseRef ?? "").toLowerCase().includes(q) ||
          (h.caseTitle ?? "").toLowerCase().includes(q) ||
          h.courtName.toLowerCase().includes(q) ||
          (h.partiesInfo ?? "").toLowerCase().includes(q),
      );
    }
    return rows
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
      .map((h) => ({ ...h, court: h.courtId ? db.courts.find((c) => c.id === h.courtId) : undefined }));
  },
);

export const listAllScheduledHearings = cache(
  (f: { status?: string; published?: boolean } = {}): (ScheduledHearing & { court?: Court })[] => {
    const db = getDB();
    let rows = [...db.scheduledHearings];
    if (f.status) rows = rows.filter((h) => h.status === f.status);
    if (f.published !== undefined) rows = rows.filter((h) => h.published === f.published);
    return rows
      .sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt))
      .map((h) => ({ ...h, court: h.courtId ? db.courts.find((c) => c.id === h.courtId) : undefined }));
  },
);

/** The date shown as "schedule last updated" on public pages. */
export const scheduleLastUpdated = cache((): string | undefined => {
  const rows = [...getDB().scheduledHearings].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return rows[0]?.updatedAt;
});

/* ------------------------------------------------------------------ */
/* Legal assistance requests (§9)                                      */

export const listAssistanceRequestsForUser = cache((userId: string): AssistanceRequest[] =>
  getDB()
    .assistanceRequests.filter((r) => r.clientId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
);

export const listAllAssistanceRequests = cache(
  (stage?: string): AssistanceRequest[] => {
    const rows = [...getDB().assistanceRequests];
    return rows
      .filter((r) => (stage ? r.stage === stage : true))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },
);

export const getAssistanceRequest = cache(
  (user: Profile, id: string): AssistanceRequest | null => {
    const request = getDB().assistanceRequests.find((r) => r.id === id || r.reference === id);
    if (!request || !canViewAssistanceRequest(user, request)) return null;
    return request;
  },
);

/* ------------------------------------------------------------------ */
/* Lawyers — profiles & featured listings (§7, §8)                     */

/** Lawyers whose featured window is currently active. */
export const listFeaturedLawyers = cache((limit?: number): LawyerListing[] => {
  const now = new Date().toISOString();
  const db = getDB();
  const featured = db.lawyers
    .filter((l) => l.featuredUntil && l.featuredUntil > now && l.verification !== "pending")
    .sort((a, b) => (b.featuredUntil ?? "").localeCompare(a.featuredUntil ?? ""));
  return limit ? featured.slice(0, limit) : featured;
});

export const getLawyerListingById = cache((id: string): LawyerListing | undefined =>
  getDB().lawyers.find((l) => l.id === id),
);

export const getLawyerListingForUser = cache((userId: string): LawyerListing | undefined =>
  getDB().lawyers.find((l) => l.userId === userId),
);

/* ------------------------------------------------------------------ */
/* Admin overview (§12)                                                */

export const servicesMetrics = cache(() => {
  const apps = applicationMetrics();
  const pay = paymentMetrics();
  const db = getDB();
  return {
    applications: apps,
    payments: pay,
    assistance: {
      open: db.assistanceRequests.filter((r) => !["completed", "rejected", "matched"].includes(r.stage)).length,
      total: db.assistanceRequests.length,
    },
    featuredActive: listFeaturedLawyers().length,
    scheduleEntries: db.scheduledHearings.filter((h) => h.published && h.status === "scheduled").length,
  };
});

export type { DemoDB };
