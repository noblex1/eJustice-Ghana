/**
 * Server-side queries for the services platform (v2 MVP) — case
 * applications, payments, messaging, hearing schedules, assistance
 * requests and case-type/fee configuration.
 *
 * Dual data mode: when `SUPABASE_DATA_MODE=supabase` every read is
 * served from the Supabase tables in migration `0010_services.sql`
 * (+ `0011_services_cutover.sql`) through src/lib/supabase/services-db.ts
 * — the demo JSON store is never touched. Otherwise the demo store is
 * used exactly as before. The composed shapes (ApplicationRow,
 * ApplicationView, ConversationRow, …) are identical in both modes, and
 * permission checks (canViewApplication / canViewAssistanceRequest)
 * stay in this layer for both modes.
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
import { isSupabaseDataMode } from "../supabase/server";
import { isDemoLawyer, isDemoScheduledHearing } from "../demo/markers";
import {
  getAssistanceRequestSb,
  getCaseTypeSb,
  getCourtByIdSb,
  getConversationSb,
  getLawyerListingForUserSb,
  getLawyerListingSb,
  getPaymentSb,
  getProfileByIdSb,
  getServiceConfigSb,
  getApplicationByIdSb,
  listAllApplicationsSb,
  listAllAssistanceRequestsSb,
  listApplicationDocumentsSb,
  listApplicationEventsSb,
  listApplicationsForUserSb,
  listAssistanceRequestsForUserSb,
  listCaseTypesSb,
  listConversationMessagesSb,
  listConversationsSb,
  listDeliveriesSb,
  listFeaturedLawyersSb,
  listPaymentsSb,
  listScheduledHearingsSb,
  listStaffProfilesSb,
  paymentMetricsSb,
  scheduleLastUpdatedSb,
} from "../supabase/services-db";

/* ------------------------------------------------------------------ */
/* Case types & fees (§4)                                              */

export const listCaseTypes = cache(async (activeOnly = true): Promise<CaseTypeConfig[]> => {
  if (isSupabaseDataMode()) {
    return listCaseTypesSb(activeOnly);
  }
  const rows = [...getDB().caseTypes];
  return rows
    .filter((t) => (activeOnly ? t.active : true))
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
});

export const getCaseType = cache(async (id: string): Promise<CaseTypeConfig | undefined> => {
  if (isSupabaseDataMode()) {
    return getCaseTypeSb(id);
  }
  return getDB().caseTypes.find((t) => t.id === id);
});

export const getServiceConfig = cache(async (): Promise<ServiceConfig> => {
  if (isSupabaseDataMode()) {
    return getServiceConfigSb();
  }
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
  async (userId: string): Promise<ApplicationRow[]> => {
    if (isSupabaseDataMode()) {
      const applications = await listApplicationsForUserSb(userId);
      return Promise.all(
        applications.map(async (application) => ({
          application,
          caseType: await getCaseTypeSb(application.caseTypeId),
          court: application.courtId ? await getCourtByIdSb(application.courtId) : undefined,
          assignedStaffName: application.assignedStaffId
            ? (await getProfileByIdSb(application.assignedStaffId))?.fullName
            : undefined,
        })),
      );
    }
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
  async (f: ApplicationFilters = {}): Promise<ApplicationRow[]> => {
    if (isSupabaseDataMode()) {
      const applications = await listAllApplicationsSb(f);
      return Promise.all(
        applications.map(async (application) => ({
          application,
          caseType: await getCaseTypeSb(application.caseTypeId),
          court: application.courtId ? await getCourtByIdSb(application.courtId) : undefined,
          assignedStaffName: application.assignedStaffId
            ? (await getProfileByIdSb(application.assignedStaffId))?.fullName
            : undefined,
        })),
      );
    }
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

export const getApplicationById = cache(async (idOrRef: string): Promise<CaseApplication | undefined> => {
  if (isSupabaseDataMode()) {
    return getApplicationByIdSb(idOrRef);
  }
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
  async (user: Profile, idOrRef: string): Promise<ApplicationView | null> => {
    const application = await getApplicationById(idOrRef);
    // Permission checks stay in the query layer for both data modes.
    if (!application || !canViewApplication(user, application)) return null;

    if (isSupabaseDataMode()) {
      const [caseType, court, events, documents, payments, deliveries, assignedStaff] =
        await Promise.all([
          getCaseTypeSb(application.caseTypeId),
          application.courtId ? getCourtByIdSb(application.courtId) : Promise.resolve(undefined),
          listApplicationEventsSb(application.id, true),
          listApplicationDocumentsSb(application.id),
          // Client view sees only filing-fee payments.
          listPaymentsSb({ linkedId: application.id }).then((rows) =>
            rows.filter((p) => p.purpose === "case_filing"),
          ),
          listDeliveriesSb(application.id),
          application.assignedStaffId
            ? getProfileByIdSb(application.assignedStaffId)
            : Promise.resolve(undefined),
        ]);
      return { application, caseType, court, events, documents, payments, deliveries, assignedStaff };
    }

    const db = getDB();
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
  async (idOrRef: string): Promise<ApplicationView | null> => {
    const application = await getApplicationById(idOrRef);
    if (!application) return null;

    if (isSupabaseDataMode()) {
      const [caseType, court, events, documents, payments, deliveries, assignedStaff] =
        await Promise.all([
          getCaseTypeSb(application.caseTypeId),
          application.courtId ? getCourtByIdSb(application.courtId) : Promise.resolve(undefined),
          listApplicationEventsSb(application.id),
          listApplicationDocumentsSb(application.id),
          // Staff view sees every payment purpose linked to the application.
          listPaymentsSb({ linkedId: application.id }),
          listDeliveriesSb(application.id),
          application.assignedStaffId
            ? getProfileByIdSb(application.assignedStaffId)
            : Promise.resolve(undefined),
        ]);
      return { application, caseType, court, events, documents, payments, deliveries, assignedStaff };
    }

    const db = getDB();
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

export const listStaffProfiles = cache(async (): Promise<Profile[]> => {
  if (isSupabaseDataMode()) {
    return listStaffProfilesSb();
  }
  return getDB()
    .profiles.filter((p) => p.role === "staff" && p.status === "active")
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
});

export const applicationMetrics = cache(async () => {
  if (isSupabaseDataMode()) {
    const applications = await listAllApplicationsSb();
    const byStage = (stage: string) => applications.filter((a) => a.stage === stage).length;
    return {
      total: applications.length,
      submitted: byStage("submitted"),
      underReview: byStage("under_review"),
      awaitingInfo: byStage("awaiting_info"),
      processing: byStage("processing"),
      submittedToCourt: byStage("submitted_to_court"),
      completed: byStage("completed"),
      rejected: byStage("rejected"),
      unpaid: applications.filter((a) => a.paymentStatus === "unpaid" && a.stage !== "rejected" && a.stage !== "completed").length,
      pendingVerification: applications.filter((a) => a.paymentStatus === "pending").length,
    };
  }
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
  async (f: { payerId?: string; purpose?: string; status?: string; linkedId?: string } = {}): Promise<Payment[]> => {
    if (isSupabaseDataMode()) {
      return listPaymentsSb(f);
    }
    let rows = [...getDB().payments];
    if (f.payerId) rows = rows.filter((p) => p.payerId === f.payerId);
    if (f.purpose) rows = rows.filter((p) => p.purpose === f.purpose);
    if (f.status) rows = rows.filter((p) => p.status === f.status);
    if (f.linkedId) rows = rows.filter((p) => p.linkedId === f.linkedId);
    return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
);

export const getPayment = cache(async (id: string): Promise<Payment | undefined> => {
  if (isSupabaseDataMode()) {
    return getPaymentSb(id);
  }
  return getDB().payments.find((p) => p.id === id || p.reference === id);
});

export const paymentMetrics = cache(async () => {
  if (isSupabaseDataMode()) {
    return paymentMetricsSb();
  }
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
export const listConversationsForUser = cache(async (user: Profile): Promise<ConversationRow[]> => {
  if (isSupabaseDataMode()) {
    const conversations = (await listConversationsSb()).filter((c) => {
      if (user.role === "staff") {
        // Staff inbox: all non-lawyer enquiries (support, assistance, general)
        // Lawyer contexts stay with the lawyer and their client.
        if (c.lawyerId) return c.lawyerId === user.id;
        // Staff see all operational conversations (not filtered by assignment)
        return true;
      }
      if (user.role === "admin") {
        // Admin does NOT see messages - operational communication is staff's responsibility
        return false;
      }
      return c.clientId === user.id || c.lawyerId === user.id;
    });
    // listConversationsSb already orders by last_message_at desc.
    return Promise.all(
      conversations.map(async (conversation) => {
        const msgs = await listConversationMessagesSb(conversation.id);
        const lastMessage = msgs
          .slice()
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          .at(-1);
        const unread = msgs.filter(
          (m) => m.senderId !== user.id && !(user.id in (m.reads ?? {})),
        ).length;
        return { conversation, lastMessage, unread };
      }),
    );
  }
  const db = getDB();
  return db.conversations
    .filter((c) => {
      if (user.role === "staff") {
        // Staff inbox: all non-lawyer enquiries (support, assistance, general)
        // Lawyer contexts stay with the lawyer and their client.
        if (c.lawyerId) return c.lawyerId === user.id;
        // Staff see all operational conversations
        return true;
      }
      if (user.role === "admin") {
        // Admin does NOT see messages - operational communication is staff's responsibility
        return false;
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
  async (
    user: Profile,
    id: string,
  ): Promise<{ conversation: Conversation; messages: ConversationMessage[] } | null> => {
    if (isSupabaseDataMode()) {
      const conversation = await getConversationSb(id);
      if (!conversation) return null;
      const isParticipant =
        conversation.clientId === user.id ||
        conversation.lawyerId === user.id ||
        (user.role === "staff" && !conversation.lawyerId);
      if (!isParticipant) return null;
      // listConversationMessagesSb already orders by created_at asc.
      return { conversation, messages: await listConversationMessagesSb(id) };
    }
    const db = getDB();
    const conversation = db.conversations.find((c) => c.id === id);
    if (!conversation) return null;
    const isParticipant =
      conversation.clientId === user.id ||
      conversation.lawyerId === user.id ||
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

export const unreadMessageCount = cache(async (userId: string): Promise<number> => {
  if (isSupabaseDataMode()) {
    const [asClient, asLawyer, asStaff] = await Promise.all([
      listConversationsSb({ clientId: userId }),
      listConversationsSb({ lawyerId: userId }),
      listConversationsSb({ staffId: userId }),
    ]);
    const seen = new Set<string>();
    const mine = [...asClient, ...asLawyer, ...asStaff].filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
    const messageLists = await Promise.all(mine.map((c) => listConversationMessagesSb(c.id)));
    let count = 0;
    for (const msgs of messageLists) {
      count += msgs.filter(
        (m) => m.senderId !== userId && !(userId in (m.reads ?? {})),
      ).length;
    }
    return count;
  }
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
  async (
    f: { courtId?: string; region?: string; q?: string } = {},
  ): Promise<(ScheduledHearing & { court?: Court })[]> => {
    if (isSupabaseDataMode()) {
      // upcomingOnly = published && status "scheduled" && scheduledAt >= now,
      // ordered ascending — identical to the demo filter below.
      const rows = (await listScheduledHearingsSb({ upcomingOnly: true })).filter(
        (h) => !isDemoScheduledHearing(h),
      );
      let filtered = rows;
      if (f.courtId) filtered = filtered.filter((h) => h.courtId === f.courtId);
      if (f.region) filtered = filtered.filter((h) => h.region === f.region);
      if (f.q) {
        const q = f.q.toLowerCase();
        filtered = filtered.filter(
          (h) =>
            (h.caseRef ?? "").toLowerCase().includes(q) ||
            (h.caseTitle ?? "").toLowerCase().includes(q) ||
            h.courtName.toLowerCase().includes(q) ||
            (h.partiesInfo ?? "").toLowerCase().includes(q),
        );
      }
      return Promise.all(
        filtered.map(async (h) => ({
          ...h,
          court: h.courtId ? await getCourtByIdSb(h.courtId) : undefined,
        })),
      );
    }
    const db = getDB();
    const now = new Date().toISOString();
    let rows = db.scheduledHearings.filter(
      (h) =>
        h.published &&
        h.status === "scheduled" &&
        h.scheduledAt >= now &&
        !isDemoScheduledHearing(h),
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
  async (
    f: { status?: string; published?: boolean } = {},
  ): Promise<(ScheduledHearing & { court?: Court })[]> => {
    if (isSupabaseDataMode()) {
      const rows = await listScheduledHearingsSb({ status: f.status, published: f.published });
      return Promise.all(
        rows.map(async (h) => ({
          ...h,
          court: h.courtId ? await getCourtByIdSb(h.courtId) : undefined,
        })),
      );
    }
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
export const scheduleLastUpdated = cache(async (): Promise<string | undefined> => {
  if (isSupabaseDataMode()) {
    return scheduleLastUpdatedSb();
  }
  const rows = [...getDB().scheduledHearings]
    .filter((h) => h.published && !isDemoScheduledHearing(h))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return rows[0]?.updatedAt;
});

/* ------------------------------------------------------------------ */
/* Legal assistance requests (§9)                                      */

export const listAssistanceRequestsForUser = cache(async (userId: string): Promise<AssistanceRequest[]> => {
  if (isSupabaseDataMode()) {
    return listAssistanceRequestsForUserSb(userId);
  }
  return getDB()
    .assistanceRequests.filter((r) => r.clientId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
});

export const listAllAssistanceRequests = cache(
  async (stage?: string): Promise<AssistanceRequest[]> => {
    if (isSupabaseDataMode()) {
      return listAllAssistanceRequestsSb(stage);
    }
    const rows = [...getDB().assistanceRequests];
    return rows
      .filter((r) => (stage ? r.stage === stage : true))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  },
);

export const getAssistanceRequest = cache(
  async (user: Profile, id: string): Promise<AssistanceRequest | null> => {
    // Permission checks stay in the query layer for both data modes.
    const request = isSupabaseDataMode()
      ? await getAssistanceRequestSb(id)
      : getDB().assistanceRequests.find((r) => r.id === id || r.reference === id);
    if (!request || !canViewAssistanceRequest(user, request)) return null;
    return request;
  },
);

/* ------------------------------------------------------------------ */
/* Lawyers — profiles & featured listings (§7, §8)                     */

/** Lawyers whose featured window is currently active. */
export const listFeaturedLawyers = cache(async (limit?: number): Promise<LawyerListing[]> => {
  if (isSupabaseDataMode()) {
    const rows = await listFeaturedLawyersSb(limit);
    return rows.filter((l) => !isDemoLawyer(l));
  }
  const now = new Date().toISOString();
  const db = getDB();
  const featured = db.lawyers
    .filter(
      (l) =>
        l.featuredUntil &&
        l.featuredUntil > now &&
        l.verification !== "pending" &&
        !isDemoLawyer(l),
    )
    .sort((a, b) => (b.featuredUntil ?? "").localeCompare(a.featuredUntil ?? ""));
  return limit ? featured.slice(0, limit) : featured;
});

export const getLawyerListingById = cache(async (id: string): Promise<LawyerListing | undefined> => {
  if (isSupabaseDataMode()) {
    return getLawyerListingSb(id);
  }
  return getDB().lawyers.find((l) => l.id === id);
});

export const getLawyerListingForUser = cache(async (userId: string): Promise<LawyerListing | undefined> => {
  if (isSupabaseDataMode()) {
    return getLawyerListingForUserSb(userId);
  }
  return getDB().lawyers.find((l) => l.userId === userId);
});

/* ------------------------------------------------------------------ */
/* Admin overview (§12)                                                */

export const servicesMetrics = cache(async () => {
  if (isSupabaseDataMode()) {
    const [apps, pay, requests, featured, scheduleEntries] = await Promise.all([
      applicationMetrics(),
      paymentMetricsSb(),
      listAllAssistanceRequestsSb(),
      listFeaturedLawyersSb(),
      listScheduledHearingsSb({ status: "scheduled", published: true }),
    ]);
    return {
      applications: apps,
      payments: pay,
      assistance: {
        open: requests.filter((r) => !["completed", "rejected", "matched"].includes(r.stage)).length,
        total: requests.length,
      },
      featuredActive: featured.length,
      scheduleEntries: scheduleEntries.length,
    };
  }
  const apps = await applicationMetrics();
  const pay = await paymentMetrics();
  const db = getDB();
  return {
    applications: apps,
    payments: pay,
    assistance: {
      open: db.assistanceRequests.filter((r) => !["completed", "rejected", "matched"].includes(r.stage)).length,
      total: db.assistanceRequests.length,
    },
    featuredActive: (await listFeaturedLawyers()).length,
    scheduleEntries: db.scheduledHearings.filter((h) => h.published && h.status === "scheduled").length,
  };
});

export type { DemoDB };
