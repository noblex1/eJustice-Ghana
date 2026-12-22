/**
 * Supabase data layer for the services platform (v2 MVP) — the cutover
 * counterpart of the demo JSON store collections in src/lib/demo/store.ts.
 *
 * Every function here maps 1:1 to the tables in
 * supabase/migrations/0010_services.sql (+ 0011_services_cutover.sql):
 *
 *   case_types / service_config        → CaseTypeConfig / ServiceConfig
 *   case_applications                  → CaseApplication (+ child tables)
 *   application_events                 → ApplicationEvent
 *   application_documents              → ApplicationDocument
 *   application_deliveries             → DeliveryRecord
 *   payments                           → Payment
 *   conversations / conversation_messages → Conversation / Message
 *   scheduled_hearings                 → ScheduledHearing
 *   assistance_requests                → AssistanceRequest
 *   lawyers (0010 extensions)          → LawyerListing extras
 *
 * Access model (mirrors the demo store and 0008_cutover_rls.sql):
 * server actions run in a trusted server context, so reads and writes go
 * through the service-role client and permission checks live in the
 * action/query layer (permissions.ts), exactly as they do in demo mode.
 * RLS still protects every table against direct anon-key access.
 *
 * Timestamps are normalised to `new Date(x).toISOString()` so that the
 * string comparisons the UI relies on (e.g. `scheduledAt >= now()`)
 * behave identically to the demo store.
 */
import "server-only";
import { serviceSupabase } from "./server";
import type {
  ApplicationDocument,
  ApplicationEvent,
  ApplicationStage,
  AssistanceRequest,
  CaseApplication,
  CaseTypeInfoField,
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

type Sb = ReturnType<typeof serviceSupabase>;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */

function svc(): Sb {
  return serviceSupabase();
}

/** Normalise a Postgres timestamp to the ISO form the demo store uses. */
function iso(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  return new Date(value).toISOString();
}

function isoOrNull(value: string | undefined): string | null {
  return value ? value : null;
}

/** Postgres numeric columns arrive as numbers via PostgREST, but be
 *  defensive — some drivers return decimal columns as strings. */
function num(value: unknown, fallback = 0): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value !== "" && !Number.isNaN(Number(value))) return Number(value);
  return fallback;
}

type Json = Record<string, unknown>;

function json(value: unknown): Json | null {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Json;
  return null;
}

/* ------------------------------------------------------------------ */
/* Courts & profiles (read-only dependencies from the core schema)     */

interface CourtRow {
  id: string;
  name: string;
  type: string;
  region: string;
  district: string | null;
  created_at: string;
}

interface ProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: Profile["role"];
  court_id: string | null;
  phone: string | null;
  status: Profile["status"];
  created_at: string;
}

export function mapProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    courtId: row.court_id ?? undefined,
    phone: row.phone ?? undefined,
    status: row.status,
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
  };
}

export function mapCourt(row: CourtRow): Court {
  return {
    id: row.id,
    name: row.name,
    type: row.type as Court["type"],
    region: row.region as Court["region"],
    district: row.district ?? "",
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
  };
}

export async function listCourtsSb(): Promise<Court[]> {
  const { data, error } = await svc().from("courts").select("id,name,type,region,district,created_at").order("name");
  if (error) throw new Error(`Supabase courts read failed: ${error.message}`);
  return (data ?? []).map((c) => mapCourt(c as CourtRow));
}

export async function getCourtByIdSb(id: string): Promise<Court | undefined> {
  const { data, error } = await svc().from("courts").select("id,name,type,region,district,created_at").eq("id", id).maybeSingle();
  if (error) throw new Error(`Supabase court read failed: ${error.message}`);
  return data ? mapCourt(data as CourtRow) : undefined;
}

export async function listStaffProfilesSb(): Promise<Profile[]> {
  const { data, error } = await svc()
    .from("profiles")
    .select("id,email,full_name,role,court_id,phone,status,created_at")
    .eq("role", "staff")
    .eq("status", "active")
    .order("full_name");
  if (error) throw new Error(`Supabase profiles read failed: ${error.message}`);
  return (data ?? []).map((p) => mapProfile(p as ProfileRow));
}

export async function getProfileByIdSb(id: string): Promise<Profile | undefined> {
  const { data, error } = await svc()
    .from("profiles")
    .select("id,email,full_name,role,court_id,phone,status,created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Supabase profile read failed: ${error.message}`);
  return data ? mapProfile(data as ProfileRow) : undefined;
}

/* ------------------------------------------------------------------ */
/* Case types & service config (§4, §9)                                */

interface CaseTypeRow {
  id: string;
  name: string;
  category: string;
  description: string;
  applicable_court: string;
  statutory_fee: number | string;
  service_charge: number | string;
  required_documents: string[] | null;
  required_info: CaseTypeInfoField[] | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

function mapCaseType(row: CaseTypeRow): CaseTypeConfig {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    description: row.description,
    applicableCourt: row.applicable_court,
    statutoryFee: num(row.statutory_fee),
    serviceCharge: num(row.service_charge),
    requiredDocuments: row.required_documents ?? [],
    requiredInfo: row.required_info ?? [],
    active: row.active,
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
    updatedAt: iso(row.updated_at) ?? new Date().toISOString(),
  };
}

export async function listCaseTypesSb(activeOnly = true): Promise<CaseTypeConfig[]> {
  let query = svc().from("case_types").select("*").order("category").order("name");
  if (activeOnly) query = query.eq("active", true);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase case_types read failed: ${error.message}`);
  return (data ?? []).map((t) => mapCaseType(t as CaseTypeRow));
}

export async function getCaseTypeSb(id: string): Promise<CaseTypeConfig | undefined> {
  const { data, error } = await svc().from("case_types").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Supabase case_type read failed: ${error.message}`);
  return data ? mapCaseType(data as CaseTypeRow) : undefined;
}

/** Upsert (admin save). `id` may be a new slug. */
export async function upsertCaseTypeSb(input: {
  id: string;
  name: string;
  category: string;
  description: string;
  applicableCourt: string;
  statutoryFee: number;
  serviceCharge: number;
  requiredDocuments: string[];
  requiredInfo: CaseTypeInfoField[];
  active: boolean;
}): Promise<void> {
  const { error } = await svc().from("case_types").upsert(
    {
      id: input.id,
      name: input.name,
      category: input.category,
      description: input.description,
      applicable_court: input.applicableCourt,
      statutory_fee: input.statutoryFee,
      service_charge: input.serviceCharge,
      required_documents: input.requiredDocuments,
      required_info: input.requiredInfo,
      active: input.active,
    },
    { onConflict: "id" },
  );
  if (error) throw new Error(`Supabase case_types write failed: ${error.message}`);
}

export async function setCaseTypeActiveSb(id: string, active: boolean): Promise<void> {
  const { error } = await svc().from("case_types").update({ active }).eq("id", id);
  if (error) throw new Error(`Supabase case_types update failed: ${error.message}`);
}

interface ServiceConfigRow {
  id: string;
  assistance_service_charge: number | string;
  featured_lawyer_price: number | string;
  featured_duration_days: number;
  updated_at: string;
}

export async function getServiceConfigSb(): Promise<ServiceConfig> {
  const { data, error } = await svc().from("service_config").select("*").eq("id", "default").maybeSingle();
  if (error) throw new Error(`Supabase service_config read failed: ${error.message}`);
  if (!data) {
    return {
      id: "default",
      assistanceServiceCharge: 0,
      featuredLawyerPrice: 0,
      featuredDurationDays: 30,
      updatedAt: new Date().toISOString(),
    };
  }
  const row = data as ServiceConfigRow;
  return {
    id: "default",
    assistanceServiceCharge: num(row.assistance_service_charge),
    featuredLawyerPrice: num(row.featured_lawyer_price),
    featuredDurationDays: row.featured_duration_days ?? 30,
    updatedAt: iso(row.updated_at) ?? new Date().toISOString(),
  };
}

export async function saveServiceConfigSb(
  config: Pick<ServiceConfig, "assistanceServiceCharge" | "featuredLawyerPrice" | "featuredDurationDays">,
  updatedBy?: string,
): Promise<void> {
  const { error } = await svc().from("service_config").upsert(
    {
      id: "default",
      assistance_service_charge: config.assistanceServiceCharge,
      featured_lawyer_price: config.featuredLawyerPrice,
      featured_duration_days: config.featuredDurationDays,
      updated_by: updatedBy ?? null,
    },
    { onConflict: "id" },
  );
  if (error) throw new Error(`Supabase service_config write failed: ${error.message}`);
}

/* ------------------------------------------------------------------ */
/* Applications (§1–§3) + events, documents, deliveries                */

export type ApplicationEventType = ApplicationEvent["type"];
export type AppDocCategory = ApplicationDocument["category"];

export interface ApplicationInput {
  reference: string;
  caseTypeId: string;
  courtId?: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  applicantAddress: string;
  opposingParty?: { fullName: string; address: string; phone?: string; email?: string };
  title: string;
  description: string;
  extraInfo: Record<string, string>;
}

function mapApplication(
  row: Record<string, unknown>,
  deliveries: DeliveryRecord[] = [],
): CaseApplication {
  const opposing = json(row.opposing_party);
  return {
    id: String(row.id),
    reference: String(row.reference),
    caseTypeId: String(row.case_type_id),
    courtId: row.court_id ? String(row.court_id) : undefined,
    applicantId: String(row.applicant_id),
    applicantName: String(row.applicant_name),
    applicantEmail: String(row.applicant_email),
    applicantPhone: String(row.applicant_phone ?? ""),
    applicantAddress: String(row.applicant_address ?? ""),
    opposingParty: opposing
      ? {
          fullName: String(opposing.fullName ?? ""),
          address: String(opposing.address ?? ""),
          phone: opposing.phone ? String(opposing.phone) : undefined,
          email: opposing.email ? String(opposing.email) : undefined,
        }
      : undefined,
    title: String(row.title),
    description: String(row.description),
    extraInfo: (json(row.extra_info) as Record<string, string>) ?? {},
    stage: row.stage as ApplicationStage,
    paymentStatus: (row.payment_status as CaseApplication["paymentStatus"]) ?? "unpaid",
    assignedStaffId: row.assigned_staff_id ? String(row.assigned_staff_id) : undefined,
    staffNotes: row.staff_notes ? String(row.staff_notes) : undefined,
    infoRequestNote: row.info_request_note ? String(row.info_request_note) : undefined,
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : undefined,
    courtName: row.court_name ? String(row.court_name) : undefined,
    courtFileRef: row.court_file_ref ? String(row.court_file_ref) : undefined,
    courtFiledAt: iso(row.court_filed_at as string | null),
    filingNotes: row.filing_notes ? String(row.filing_notes) : undefined,
    delivery: deliveries.length ? deliveries : undefined,
    createdAt: iso(row.created_at as string) ?? new Date().toISOString(),
    updatedAt: iso(row.updated_at as string) ?? new Date().toISOString(),
  };
}

function mapEvent(row: Record<string, unknown>): ApplicationEvent {
  return {
    id: String(row.id),
    applicationId: String(row.application_id),
    type: row.type as ApplicationEventType,
    label: String(row.label),
    detail: String(row.detail ?? ""),
    actorId: row.actor_id ? String(row.actor_id) : undefined,
    actorLabel: String(row.actor_label ?? "System"),
    visibleToClient: row.visible_to_client !== false,
    at: iso(row.at as string) ?? new Date().toISOString(),
  };
}

function mapDocument(row: Record<string, unknown>): ApplicationDocument {
  return {
    id: String(row.id),
    applicationId: String(row.application_id),
    name: String(row.name),
    mime: String(row.mime),
    size: num(row.size),
    requirement: row.requirement ? String(row.requirement) : undefined,
    category: row.category as AppDocCategory,
    uploadedById: String(row.uploaded_by_id),
    uploadedByName: String(row.uploaded_by_name),
    uploadedByRole: row.uploaded_by_role as ApplicationDocument["uploadedByRole"],
    storagePath: String(row.storage_path),
    uploadedAt: iso(row.uploaded_at as string) ?? new Date().toISOString(),
  };
}

function mapDelivery(row: Record<string, unknown>): DeliveryRecord {
  return {
    id: String(row.id),
    applicationId: String(row.application_id),
    items: String(row.items),
    method: row.method as DeliveryRecord["method"],
    courier: row.courier ? String(row.courier) : undefined,
    trackingRef: row.tracking_ref ? String(row.tracking_ref) : undefined,
    recipientName: String(row.recipient_name),
    address: String(row.address),
    status: row.status as DeliveryRecord["status"],
    note: row.note ? String(row.note) : undefined,
    recordedById: String(row.recorded_by_id),
    recordedByName: String(row.recorded_by_name),
    createdAt: iso(row.created_at as string) ?? new Date().toISOString(),
    dispatchedAt: iso(row.dispatched_at as string | null),
    deliveredAt: iso(row.delivered_at as string | null),
    updatedAt: iso(row.updated_at as string) ?? new Date().toISOString(),
  };
}

/** Public reference from the shared sequence — mirrors the demo
 *  counter format EGA-YYYY-NNNNNN. */
export async function nextApplicationReferenceSb(): Promise<string> {
  const { data, error } = await svc().rpc("next_service_reference", {
    prefix: "EGA",
    seq: "ega_reference_seq",
  });
  if (error) throw new Error(`Reference generation failed: ${error.message}`);
  return String(data);
}

export async function insertApplicationSb(input: ApplicationInput): Promise<{ id: string }> {
  const { data, error } = await svc()
    .from("case_applications")
    .insert({
      reference: input.reference,
      case_type_id: input.caseTypeId,
      court_id: input.courtId || null,
      applicant_id: input.applicantId,
      applicant_name: input.applicantName,
      applicant_email: input.applicantEmail,
      applicant_phone: input.applicantPhone,
      applicant_address: input.applicantAddress,
      opposing_party: input.opposingParty ?? null,
      title: input.title,
      description: input.description,
      extra_info: input.extraInfo,
      stage: "submitted",
      payment_status: "unpaid",
    })
    .select("id")
    .single();
  if (error) throw new Error(`Supabase application insert failed: ${error.message}`);
  return { id: String(data.id) };
}

export async function getApplicationByIdSb(
  idOrRef: string,
): Promise<CaseApplication | undefined> {
  const client = svc();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrRef);
  const query = client.from("case_applications").select("*");
  const { data, error } = await (isUuid
    ? query.eq("id", idOrRef)
    : query.eq("reference", idOrRef)
  ).maybeSingle();
  if (error) throw new Error(`Supabase application read failed: ${error.message}`);
  if (!data) return undefined;
  const deliveries = await listDeliveriesSb(String(data.id));
  return mapApplication(data as Record<string, unknown>, deliveries);
}

export async function listApplicationsForUserSb(userId: string): Promise<CaseApplication[]> {
  const { data, error } = await svc()
    .from("case_applications")
    .select("*")
    .eq("applicant_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(`Supabase applications read failed: ${error.message}`);
  return (data ?? []).map((r) => mapApplication(r as Record<string, unknown>));
}

export interface ApplicationFiltersSb {
  stage?: string;
  paymentStatus?: string;
  caseTypeId?: string;
  assignedStaffId?: string;
  q?: string;
}

export async function listAllApplicationsSb(f: ApplicationFiltersSb = {}): Promise<CaseApplication[]> {
  let query = svc().from("case_applications").select("*").order("created_at");
  if (f.stage) query = query.eq("stage", f.stage);
  if (f.paymentStatus) query = query.eq("payment_status", f.paymentStatus);
  if (f.caseTypeId) query = query.eq("case_type_id", f.caseTypeId);
  if (f.assignedStaffId) query = query.eq("assigned_staff_id", f.assignedStaffId);
  if (f.q) {
    query = query.or(
      `reference.ilike.%${f.q}%,applicant_name.ilike.%${f.q}%,title.ilike.%${f.q}%`,
    );
  }
  const { data, error } = await query;
  if (error) throw new Error(`Supabase applications read failed: ${error.message}`);
  return (data ?? []).map((r) => mapApplication(r as Record<string, unknown>));
}

/** Field-level update; mirrors the demo store's direct mutations. */
export async function updateApplicationSb(
  id: string,
  patch: Partial<{
    stage: ApplicationStage;
    paymentStatus: CaseApplication["paymentStatus"];
    assignedStaffId: string | null;
    staffNotes: string | null;
    infoRequestNote: string | null;
    rejectionReason: string | null;
    courtId: string | null;
    courtName: string | null;
    courtFileRef: string | null;
    courtFiledAt: string | null;
    filingNotes: string | null;
    description: string;
    extraInfo: Record<string, string>;
  }>,
): Promise<void> {
  const update: Record<string, unknown> = {};
  if (patch.stage !== undefined) update.stage = patch.stage;
  if (patch.paymentStatus !== undefined) update.payment_status = patch.paymentStatus;
  if (patch.assignedStaffId !== undefined) update.assigned_staff_id = patch.assignedStaffId;
  if (patch.staffNotes !== undefined) update.staff_notes = patch.staffNotes;
  if (patch.infoRequestNote !== undefined) update.info_request_note = patch.infoRequestNote;
  if (patch.rejectionReason !== undefined) update.rejection_reason = patch.rejectionReason;
  if (patch.courtId !== undefined) update.court_id = patch.courtId;
  if (patch.courtName !== undefined) update.court_name = patch.courtName;
  if (patch.courtFileRef !== undefined) update.court_file_ref = patch.courtFileRef;
  if (patch.courtFiledAt !== undefined) update.court_filed_at = isoOrNull(patch.courtFiledAt ?? undefined);
  if (patch.filingNotes !== undefined) update.filing_notes = patch.filingNotes;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.extraInfo !== undefined) update.extra_info = patch.extraInfo;
  const { error } = await svc().from("case_applications").update(update).eq("id", id);
  if (error) throw new Error(`Supabase application update failed: ${error.message}`);
}

export async function insertApplicationEventSb(event: {
  applicationId: string;
  type: ApplicationEventType;
  label: string;
  detail: string;
  actorId?: string;
  actorLabel?: string;
  visibleToClient?: boolean;
}): Promise<void> {
  const { error } = await svc().from("application_events").insert({
    application_id: event.applicationId,
    type: event.type,
    label: event.label,
    detail: event.detail,
    actor_id: event.actorId ?? null,
    actor_label: event.actorLabel ?? "System",
    visible_to_client: event.visibleToClient ?? true,
  });
  if (error) throw new Error(`Supabase application event insert failed: ${error.message}`);
}

export async function listApplicationEventsSb(
  applicationId: string,
  visibleToClientOnly = false,
): Promise<ApplicationEvent[]> {
  let query = svc()
    .from("application_events")
    .select("*")
    .eq("application_id", applicationId)
    .order("at", { ascending: false });
  if (visibleToClientOnly) query = query.eq("visible_to_client", true);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase application events read failed: ${error.message}`);
  return (data ?? []).map((e) => mapEvent(e as Record<string, unknown>));
}

export async function insertApplicationDocumentSb(doc: ApplicationDocument): Promise<void> {
  const { error } = await svc().from("application_documents").insert({
    id: doc.id,
    application_id: doc.applicationId,
    name: doc.name,
    mime: doc.mime,
    size: doc.size,
    requirement: doc.requirement ?? null,
    category: doc.category,
    uploaded_by_id: doc.uploadedById,
    uploaded_by_name: doc.uploadedByName,
    uploaded_by_role: doc.uploadedByRole,
    storage_path: doc.storagePath,
  });
  if (error) throw new Error(`Supabase application document insert failed: ${error.message}`);
}

export async function listApplicationDocumentsSb(applicationId: string): Promise<ApplicationDocument[]> {
  const { data, error } = await svc()
    .from("application_documents")
    .select("*")
    .eq("application_id", applicationId)
    .order("uploaded_at", { ascending: false });
  if (error) throw new Error(`Supabase application documents read failed: ${error.message}`);
  return (data ?? []).map((d) => mapDocument(d as Record<string, unknown>));
}

export async function getApplicationDocumentSb(id: string): Promise<ApplicationDocument | undefined> {
  const { data, error } = await svc()
    .from("application_documents")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Supabase application document read failed: ${error.message}`);
  return data ? mapDocument(data as Record<string, unknown>) : undefined;
}

export async function insertDeliverySb(delivery: {
  applicationId: string;
  items: string;
  method: DeliveryRecord["method"];
  courier?: string;
  trackingRef?: string;
  recipientName: string;
  address: string;
  recordedById: string;
  recordedByName: string;
  note?: string;
}): Promise<{ id: string }> {
  const { data, error } = await svc()
    .from("application_deliveries")
    .insert({
      application_id: delivery.applicationId,
      items: delivery.items,
      method: delivery.method,
      courier: delivery.courier ?? null,
      tracking_ref: delivery.trackingRef ?? null,
      recipient_name: delivery.recipientName,
      address: delivery.address,
      recorded_by_id: delivery.recordedById,
      recorded_by_name: delivery.recordedByName,
      note: delivery.note ?? null,
      status: "pending",
    })
    .select("id")
    .single();
  if (error) throw new Error(`Supabase delivery insert failed: ${error.message}`);
  return { id: String(data.id) };
}

export async function listDeliveriesSb(applicationId: string): Promise<DeliveryRecord[]> {
  const { data, error } = await svc()
    .from("application_deliveries")
    .select("*")
    .eq("application_id", applicationId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Supabase deliveries read failed: ${error.message}`);
  return (data ?? []).map((d) => mapDelivery(d as Record<string, unknown>));
}

export async function getDeliverySb(id: string): Promise<DeliveryRecord | undefined> {
  const { data, error } = await svc()
    .from("application_deliveries")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Supabase delivery read failed: ${error.message}`);
  return data ? mapDelivery(data as Record<string, unknown>) : undefined;
}

export async function updateDeliverySb(
  id: string,
  patch: Partial<{
    status: DeliveryRecord["status"];
    dispatchedAt: string | null;
    deliveredAt: string | null;
    note: string | null;
  }>,
): Promise<void> {
  const update: Record<string, unknown> = {};
  if (patch.status !== undefined) update.status = patch.status;
  if (patch.dispatchedAt !== undefined) update.dispatched_at = isoOrNull(patch.dispatchedAt ?? undefined);
  if (patch.deliveredAt !== undefined) update.delivered_at = isoOrNull(patch.deliveredAt ?? undefined);
  if (patch.note !== undefined) update.note = patch.note;
  const { error } = await svc().from("application_deliveries").update(update).eq("id", id);
  if (error) throw new Error(`Supabase delivery update failed: ${error.message}`);
}

/* ------------------------------------------------------------------ */
/* Payments (§5)                                                       */

export type PaymentPurpose = Payment["purpose"];

function mapPayment(row: Record<string, unknown>): Payment {
  return {
    id: String(row.id),
    reference: String(row.reference),
    purpose: row.purpose as PaymentPurpose,
    linkedId: row.linked_id ? String(row.linked_id) : undefined,
    caseTypeId: row.case_type_id ? String(row.case_type_id) : undefined,
    payerId: String(row.payer_id),
    payerName: String(row.payer_name),
    payerEmail: String(row.payer_email),
    statutoryFee: num(row.statutory_fee),
    serviceCharge: num(row.service_charge),
    total: num(row.total),
    method: "paybay",
    status: row.status as Payment["status"],
    paybayReference: row.paybay_reference ? String(row.paybay_reference) : undefined,
    checkoutUrl: row.checkout_url ? String(row.checkout_url) : undefined,
    receiptNumber: row.receipt_number ? String(row.receipt_number) : undefined,
    paidAt: iso(row.paid_at as string | null),
    verifiedById: row.verified_by_id ? String(row.verified_by_id) : undefined,
    verifiedByName: row.verified_by_name ? String(row.verified_by_name) : undefined,
    verifiedAt: iso(row.verified_at as string | null),
    metadata: (json(row.metadata) as Record<string, string>) ?? undefined,
    createdAt: iso(row.created_at as string) ?? new Date().toISOString(),
    updatedAt: iso(row.updated_at as string) ?? new Date().toISOString(),
  };
}

export async function nextPaymentReferenceSb(): Promise<string> {
  const { data, error } = await svc().rpc("next_service_reference", {
    prefix: "EGP",
    seq: "egp_reference_seq",
  });
  if (error) throw new Error(`Reference generation failed: ${error.message}`);
  return String(data);
}

export interface PaymentInput {
  reference: string;
  purpose: PaymentPurpose;
  linkedId?: string;
  caseTypeId?: string;
  payerId: string;
  payerName: string;
  payerEmail: string;
  statutoryFee: number;
  serviceCharge: number;
  checkoutUrl?: string;
  paybayReference?: string;
  metadata?: Record<string, string>;
}

export async function insertPaymentSb(input: PaymentInput): Promise<{ id: string }> {
  const { data, error } = await svc()
    .from("payments")
    .insert({
      reference: input.reference,
      purpose: input.purpose,
      linked_id: input.linkedId ?? null,
      case_type_id: input.caseTypeId ?? null,
      payer_id: input.payerId,
      payer_name: input.payerName,
      payer_email: input.payerEmail,
      statutory_fee: input.statutoryFee,
      service_charge: input.serviceCharge,
      total: input.statutoryFee + input.serviceCharge,
      status: "pending",
      checkout_url: input.checkoutUrl ?? null,
      paybay_reference: input.paybayReference ?? null,
      metadata: input.metadata ?? null,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Supabase payment insert failed: ${error.message}`);
  return { id: String(data.id) };
}

export async function getPaymentSb(idOrRef: string): Promise<Payment | undefined> {
  const client = svc();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrRef);
  const query = client.from("payments").select("*");
  const { data, error } = await (isUuid
    ? query.eq("id", idOrRef)
    : query.eq("reference", idOrRef)
  ).maybeSingle();
  if (error) throw new Error(`Supabase payment read failed: ${error.message}`);
  return data ? mapPayment(data as Record<string, unknown>) : undefined;
}

export interface PaymentFiltersSb {
  payerId?: string;
  purpose?: string;
  status?: string;
  linkedId?: string;
}

export async function listPaymentsSb(f: PaymentFiltersSb = {}): Promise<Payment[]> {
  let query = svc().from("payments").select("*").order("created_at", { ascending: false });
  if (f.payerId) query = query.eq("payer_id", f.payerId);
  if (f.purpose) query = query.eq("purpose", f.purpose);
  if (f.status) query = query.eq("status", f.status);
  if (f.linkedId) query = query.eq("linked_id", f.linkedId);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase payments read failed: ${error.message}`);
  return (data ?? []).map((p) => mapPayment(p as Record<string, unknown>));
}

/** Full mutation surface for the payment lifecycle (checkout, pay,
 *  verify, refund) — mirrors the demo store's direct mutations. */
export async function updatePaymentSb(
  id: string,
  patch: Partial<{
    status: Payment["status"];
    paybayReference: string | null;
    checkoutUrl: string | null;
    receiptNumber: string | null;
    paidAt: string | null;
    verifiedById: string | null;
    verifiedByName: string | null;
    verifiedAt: string | null;
    metadata: Record<string, string> | null;
  }>,
): Promise<void> {
  const update: Record<string, unknown> = {};
  if (patch.status !== undefined) update.status = patch.status;
  if (patch.paybayReference !== undefined) update.paybay_reference = patch.paybayReference;
  if (patch.checkoutUrl !== undefined) update.checkout_url = patch.checkoutUrl;
  if (patch.receiptNumber !== undefined) update.receipt_number = patch.receiptNumber;
  if (patch.paidAt !== undefined) update.paid_at = isoOrNull(patch.paidAt ?? undefined);
  if (patch.verifiedById !== undefined) update.verified_by_id = patch.verifiedById;
  if (patch.verifiedByName !== undefined) update.verified_by_name = patch.verifiedByName;
  if (patch.verifiedAt !== undefined) update.verified_at = isoOrNull(patch.verifiedAt ?? undefined);
  if (patch.metadata !== undefined) update.metadata = patch.metadata;
  const { error } = await svc().from("payments").update(update).eq("id", id);
  if (error) throw new Error(`Supabase payment update failed: ${error.message}`);
}

export async function paymentMetricsSb() {
  const payments = await listPaymentsSb();
  const paid = payments.filter((p) => p.status === "paid");
  return {
    totalCollected: paid.reduce((sum, p) => sum + p.total, 0),
    statutoryCollected: paid.reduce((sum, p) => sum + p.statutoryFee, 0),
    serviceCollected: paid.reduce((sum, p) => sum + p.serviceCharge, 0),
    pending: payments.filter((p) => p.status === "pending").length,
    awaitingVerification: paid.filter((p) => !p.verifiedAt).length,
    count: payments.length,
  };
}

/* ------------------------------------------------------------------ */
/* Messaging (§3, §10)                                                 */

function mapConversation(row: Record<string, unknown>): Conversation {
  return {
    id: String(row.id),
    context: row.context as Conversation["context"],
    contextRef: row.context_ref ? String(row.context_ref) : undefined,
    contextLabel: row.context_label ? String(row.context_label) : undefined,
    subject: String(row.subject),
    clientId: String(row.client_id),
    clientName: String(row.client_name),
    staffId: row.staff_id ? String(row.staff_id) : undefined,
    staffName: row.staff_name ? String(row.staff_name) : undefined,
    lawyerId: row.lawyer_id ? String(row.lawyer_id) : undefined,
    lawyerName: row.lawyer_name ? String(row.lawyer_name) : undefined,
    status: row.status as Conversation["status"],
    lastMessageAt: iso(row.last_message_at as string) ?? new Date().toISOString(),
    createdAt: iso(row.created_at as string) ?? new Date().toISOString(),
  };
}

function mapMessage(row: Record<string, unknown>): ConversationMessage {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    senderId: String(row.sender_id),
    senderName: String(row.sender_name),
    senderRole: row.sender_role as ConversationMessage["senderRole"],
    body: String(row.body),
    reads: (json(row.reads) as Record<string, string>) ?? {},
    createdAt: iso(row.created_at as string) ?? new Date().toISOString(),
  };
}

export async function insertConversationSb(input: {
  context: Conversation["context"];
  contextRef?: string;
  contextLabel?: string;
  subject: string;
  clientId: string;
  clientName: string;
  staffId?: string;
  staffName?: string;
  lawyerId?: string;
  lawyerName?: string;
}): Promise<{ id: string }> {
  const { data, error } = await svc()
    .from("conversations")
    .insert({
      context: input.context,
      context_ref: input.contextRef ?? null,
      context_label: input.contextLabel ?? null,
      subject: input.subject,
      client_id: input.clientId,
      client_name: input.clientName,
      staff_id: input.staffId ?? null,
      staff_name: input.staffName ?? null,
      lawyer_id: input.lawyerId ?? null,
      lawyer_name: input.lawyerName ?? null,
      status: "open",
    })
    .select("id")
    .single();
  if (error) throw new Error(`Supabase conversation insert failed: ${error.message}`);
  return { id: String(data.id) };
}

export async function updateConversationSb(
  id: string,
  patch: Partial<{
    staffId: string | null;
    staffName: string | null;
    status: Conversation["status"];
    lastMessageAt: string;
  }>,
): Promise<void> {
  const update: Record<string, unknown> = {};
  if (patch.staffId !== undefined) update.staff_id = patch.staffId;
  if (patch.staffName !== undefined) update.staff_name = patch.staffName;
  if (patch.status !== undefined) update.status = patch.status;
  if (patch.lastMessageAt !== undefined) update.last_message_at = patch.lastMessageAt;
  const { error } = await svc().from("conversations").update(update).eq("id", id);
  if (error) {
    // Pre-0015 databases have the touch_updated_at trigger on conversations
    // without an updated_at column (migration 0015 adds it). A timestamp-only
    // bump must not throw after the message row has already been inserted.
    const onlyTimestamp =
      Object.keys(update).length === 1 && "last_message_at" in update;
    if (onlyTimestamp && /has no field "updated_at"/i.test(error.message)) {
      console.warn(
        "[services-db] conversations.updated_at missing; apply migration 0015_fix_conversations_updated_at.sql",
      );
      return;
    }
    throw new Error(`Supabase conversation update failed: ${error.message}`);
  }
}

export async function getConversationSb(id: string): Promise<Conversation | undefined> {
  const { data, error } = await svc().from("conversations").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Supabase conversation read failed: ${error.message}`);
  return data ? mapConversation(data as Record<string, unknown>) : undefined;
}

export async function listConversationsSb(filter?: {
  clientId?: string;
  lawyerId?: string;
  staffId?: string;
}): Promise<Conversation[]> {
  let query = svc()
    .from("conversations")
    .select("*")
    .order("last_message_at", { ascending: false });
  if (filter?.clientId) query = query.eq("client_id", filter.clientId);
  if (filter?.lawyerId) query = query.eq("lawyer_id", filter.lawyerId);
  if (filter?.staffId) query = query.eq("staff_id", filter.staffId);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase conversations read failed: ${error.message}`);
  return (data ?? []).map((c) => mapConversation(c as Record<string, unknown>));
}

export async function insertConversationMessageSb(input: {
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: ConversationMessage["senderRole"];
  body: string;
}): Promise<void> {
  const { error } = await svc().from("conversation_messages").insert({
    conversation_id: input.conversationId,
    sender_id: input.senderId,
    sender_name: input.senderName,
    sender_role: input.senderRole,
    body: input.body,
    reads: {},
  });
  if (error) throw new Error(`Supabase message insert failed: ${error.message}`);
}

export async function listConversationMessagesSb(conversationId: string): Promise<ConversationMessage[]> {
  const { data, error } = await svc()
    .from("conversation_messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at");
  if (error) throw new Error(`Supabase messages read failed: ${error.message}`);
  return (data ?? []).map((m) => mapMessage(m as Record<string, unknown>));
}

/** Merge `userId: now` into each unread message's reads map. */
export async function markConversationMessagesReadSb(
  conversationId: string,
  userId: string,
): Promise<void> {
  const now = new Date().toISOString();
  const { data, error } = await svc()
    .from("conversation_messages")
    .select("id,reads,sender_id")
    .eq("conversation_id", conversationId);
  if (error) throw new Error(`Supabase message read failed: ${error.message}`);
  for (const row of data ?? []) {
    const senderId = String((row as Record<string, unknown>).sender_id);
    if (senderId === userId) continue;
    const reads = (json(row.reads) as Record<string, string>) ?? {};
    if (userId in reads) continue;
    const merged = { ...reads, [userId]: now };
    const { error: updErr } = await svc()
      .from("conversation_messages")
      .update({ reads: merged })
      .eq("id", String(row.id));
    if (updErr) throw new Error(`Supabase message read-mark failed: ${updErr.message}`);
  }
}

/* ------------------------------------------------------------------ */
/* Scheduled hearings (§6)                                             */

function mapHearing(row: Record<string, unknown>): ScheduledHearing {
  return {
    id: String(row.id),
    courtId: row.court_id ? String(row.court_id) : undefined,
    courtName: String(row.court_name),
    region: row.region ? String(row.region) : undefined,
    location: String(row.location ?? ""),
    caseRef: row.case_ref ? String(row.case_ref) : undefined,
    caseTitle: row.case_title ? String(row.case_title) : undefined,
    partiesInfo: row.parties_info ? String(row.parties_info) : undefined,
    hearingType: String(row.hearing_type ?? "Mentioning"),
    scheduledAt: iso(row.scheduled_at as string) ?? new Date().toISOString(),
    status: row.status as ScheduledHearing["status"],
    source: String(row.source ?? ""),
    note: row.note ? String(row.note) : undefined,
    published: row.published !== false,
    addedById: row.added_by_id ? String(row.added_by_id) : undefined,
    addedByName: row.added_by_name ? String(row.added_by_name) : undefined,
    createdAt: iso(row.created_at as string) ?? new Date().toISOString(),
    updatedAt: iso(row.updated_at as string) ?? new Date().toISOString(),
  };
}

export async function insertScheduledHearingSb(input: {
  courtId?: string;
  courtName: string;
  region?: string;
  location: string;
  caseRef?: string;
  caseTitle?: string;
  partiesInfo?: string;
  hearingType: string;
  scheduledAt: string;
  source: string;
  note?: string;
  published: boolean;
  addedById?: string;
  addedByName?: string;
}): Promise<{ id: string }> {
  const { data, error } = await svc()
    .from("scheduled_hearings")
    .insert({
      court_id: input.courtId ?? null,
      court_name: input.courtName,
      region: input.region ?? null,
      location: input.location,
      case_ref: input.caseRef ?? null,
      case_title: input.caseTitle ?? null,
      parties_info: input.partiesInfo ?? null,
      hearing_type: input.hearingType,
      scheduled_at: input.scheduledAt,
      source: input.source,
      note: input.note ?? null,
      published: input.published,
      added_by_id: input.addedById ?? null,
      added_by_name: input.addedByName ?? null,
      status: "scheduled",
    })
    .select("id")
    .single();
  if (error) throw new Error(`Supabase hearing insert failed: ${error.message}`);
  return { id: String(data.id) };
}

export async function updateScheduledHearingSb(
  id: string,
  patch: Partial<{
    courtId: string | null;
    courtName: string;
    region: string | null;
    location: string;
    caseRef: string | null;
    caseTitle: string | null;
    partiesInfo: string | null;
    hearingType: string;
    scheduledAt: string;
    status: ScheduledHearing["status"];
    source: string;
    note: string | null;
    published: boolean;
  }>,
): Promise<void> {
  const update: Record<string, unknown> = {};
  if (patch.courtId !== undefined) update.court_id = patch.courtId;
  if (patch.courtName !== undefined) update.court_name = patch.courtName;
  if (patch.region !== undefined) update.region = patch.region;
  if (patch.location !== undefined) update.location = patch.location;
  if (patch.caseRef !== undefined) update.case_ref = patch.caseRef;
  if (patch.caseTitle !== undefined) update.case_title = patch.caseTitle;
  if (patch.partiesInfo !== undefined) update.parties_info = patch.partiesInfo;
  if (patch.hearingType !== undefined) update.hearing_type = patch.hearingType;
  if (patch.scheduledAt !== undefined) update.scheduled_at = patch.scheduledAt;
  if (patch.status !== undefined) update.status = patch.status;
  if (patch.source !== undefined) update.source = patch.source;
  if (patch.note !== undefined) update.note = patch.note;
  if (patch.published !== undefined) update.published = patch.published;
  const { error } = await svc().from("scheduled_hearings").update(update).eq("id", id);
  if (error) throw new Error(`Supabase hearing update failed: ${error.message}`);
}

export async function deleteScheduledHearingSb(id: string): Promise<void> {
  const { error } = await svc().from("scheduled_hearings").delete().eq("id", id);
  if (error) throw new Error(`Supabase hearing delete failed: ${error.message}`);
}

export async function listScheduledHearingsSb(f: {
  status?: string;
  published?: boolean;
  upcomingOnly?: boolean;
}): Promise<ScheduledHearing[]> {
  let query = svc()
    .from("scheduled_hearings")
    .select("*")
    .order("scheduled_at", { ascending: f.upcomingOnly ? true : false });
  if (f.status) query = query.eq("status", f.status);
  if (f.published !== undefined) query = query.eq("published", f.published);
  if (f.upcomingOnly) {
    query = query.eq("published", true).eq("status", "scheduled").gte("scheduled_at", new Date().toISOString());
  }
  const { data, error } = await query;
  if (error) throw new Error(`Supabase hearings read failed: ${error.message}`);
  return (data ?? []).map((h) => mapHearing(h as Record<string, unknown>));
}

export async function scheduleLastUpdatedSb(): Promise<string | undefined> {
  const { data, error } = await svc()
    .from("scheduled_hearings")
    .select("updated_at")
    .order("updated_at", { ascending: false })
    .limit(1);
  if (error) throw new Error(`Supabase hearings read failed: ${error.message}`);
  return iso((data?.[0] as Record<string, unknown> | undefined)?.updated_at as string | undefined);
}

/* ------------------------------------------------------------------ */
/* Assistance requests (§9)                                            */

function mapAssistanceRequest(row: Record<string, unknown>): AssistanceRequest {
  return {
    id: String(row.id),
    reference: String(row.reference),
    clientId: String(row.client_id),
    clientName: String(row.client_name),
    clientEmail: String(row.client_email),
    clientPhone: String(row.client_phone ?? ""),
    areaOfPractice: row.area_of_practice ? String(row.area_of_practice) : undefined,
    region: row.region ? String(row.region) : undefined,
    description: String(row.description),
    urgency: (row.urgency as AssistanceRequest["urgency"]) ?? "normal",
    stage: row.stage as AssistanceRequest["stage"],
    assignedStaffId: row.assigned_staff_id ? String(row.assigned_staff_id) : undefined,
    proposedLawyerId: row.proposed_lawyer_id ? String(row.proposed_lawyer_id) : undefined,
    proposedLawyerName: row.proposed_lawyer_name ? String(row.proposed_lawyer_name) : undefined,
    proposalNote: row.proposal_note ? String(row.proposal_note) : undefined,
    serviceCharge: num(row.service_charge),
    paymentStatus: (row.payment_status as AssistanceRequest["paymentStatus"]) ?? "unpaid",
    paymentId: row.payment_id ? String(row.payment_id) : undefined,
    rejectionReason: row.rejection_reason ? String(row.rejection_reason) : undefined,
    staffNotes: row.staff_notes ? String(row.staff_notes) : undefined,
    createdAt: iso(row.created_at as string) ?? new Date().toISOString(),
    updatedAt: iso(row.updated_at as string) ?? new Date().toISOString(),
  };
}

export async function nextAssistanceReferenceSb(): Promise<string> {
  const { data, error } = await svc().rpc("next_service_reference", {
    prefix: "ASR",
    seq: "asr_reference_seq",
  });
  if (error) throw new Error(`Reference generation failed: ${error.message}`);
  return String(data);
}

export interface AssistanceRequestInput {
  reference: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  areaOfPractice?: string;
  region?: string;
  description: string;
  urgency: "normal" | "urgent";
  serviceCharge: number;
}

export async function insertAssistanceRequestSb(input: AssistanceRequestInput): Promise<{ id: string }> {
  const { data, error } = await svc()
    .from("assistance_requests")
    .insert({
      reference: input.reference,
      client_id: input.clientId,
      client_name: input.clientName,
      client_email: input.clientEmail,
      client_phone: input.clientPhone,
      area_of_practice: input.areaOfPractice ?? null,
      region: input.region ?? null,
      description: input.description,
      urgency: input.urgency,
      service_charge: input.serviceCharge,
      stage: "submitted",
      payment_status: "unpaid",
    })
    .select("id")
    .single();
  if (error) throw new Error(`Supabase assistance request insert failed: ${error.message}`);
  return { id: String(data.id) };
}

export async function getAssistanceRequestSb(idOrRef: string): Promise<AssistanceRequest | undefined> {
  const client = svc();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrRef);
  const query = client.from("assistance_requests").select("*");
  const { data, error } = await (isUuid
    ? query.eq("id", idOrRef)
    : query.eq("reference", idOrRef)
  ).maybeSingle();
  if (error) throw new Error(`Supabase assistance request read failed: ${error.message}`);
  return data ? mapAssistanceRequest(data as Record<string, unknown>) : undefined;
}

export async function listAssistanceRequestsForUserSb(userId: string): Promise<AssistanceRequest[]> {
  const { data, error } = await svc()
    .from("assistance_requests")
    .select("*")
    .eq("client_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Supabase assistance requests read failed: ${error.message}`);
  return (data ?? []).map((r) => mapAssistanceRequest(r as Record<string, unknown>));
}

export async function listAllAssistanceRequestsSb(stage?: string): Promise<AssistanceRequest[]> {
  let query = svc()
    .from("assistance_requests")
    .select("*")
    .order("created_at");
  if (stage) query = query.eq("stage", stage);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase assistance requests read failed: ${error.message}`);
  return (data ?? []).map((r) => mapAssistanceRequest(r as Record<string, unknown>));
}

export async function updateAssistanceRequestSb(
  id: string,
  patch: Partial<{
    stage: AssistanceRequest["stage"];
    assignedStaffId: string | null;
    proposedLawyerId: string | null;
    proposedLawyerName: string | null;
    proposalNote: string | null;
    serviceCharge: number;
    paymentStatus: AssistanceRequest["paymentStatus"];
    paymentId: string | null;
    rejectionReason: string | null;
    staffNotes: string | null;
  }>,
): Promise<void> {
  const update: Record<string, unknown> = {};
  if (patch.stage !== undefined) update.stage = patch.stage;
  if (patch.assignedStaffId !== undefined) update.assigned_staff_id = patch.assignedStaffId;
  if (patch.proposedLawyerId !== undefined) update.proposed_lawyer_id = patch.proposedLawyerId;
  if (patch.proposedLawyerName !== undefined) update.proposed_lawyer_name = patch.proposedLawyerName;
  if (patch.proposalNote !== undefined) update.proposal_note = patch.proposalNote;
  if (patch.serviceCharge !== undefined) update.service_charge = patch.serviceCharge;
  if (patch.paymentStatus !== undefined) update.payment_status = patch.paymentStatus;
  if (patch.paymentId !== undefined) update.payment_id = patch.paymentId;
  if (patch.rejectionReason !== undefined) update.rejection_reason = patch.rejectionReason;
  if (patch.staffNotes !== undefined) update.staff_notes = patch.staffNotes;
  const { error } = await svc().from("assistance_requests").update(update).eq("id", id);
  if (error) throw new Error(`Supabase assistance request update failed: ${error.message}`);
}

/* ------------------------------------------------------------------ */
/* Lawyer listings (§7, §8) — the directories `lawyers` table with the
 * 0010 profile/featured extensions.                                   */

interface LawyerRow {
  id: string;
  user_id: string | null;
  full_name: string;
  chambers_name: string | null;
  region: string;
  district: string | null;
  practice_areas: string[] | null;
  specializations: string[] | null;
  phone: string | null;
  email: string | null;
  year_called: number | null;
  ghana_bar_number: string | null;
  photo_url: string | null;
  is_verified: boolean;
  bio: string | null;
  qualifications: string[] | null;
  experience_years: number | null;
  contact_address: string | null;
  featured_until: string | null;
  featured_payment_id: string | null;
  created_at: string;
}

/** Map a directories row to the platform's LawyerListing shape.
 *  Demo-only fields fall back to sensible directory equivalents. */
function mapLawyerListing(row: LawyerRow): LawyerListing {
  return {
    id: row.id,
    fullName: row.full_name,
    practice: row.chambers_name ?? "",
    region: row.region as LawyerListing["region"],
    town: row.district ?? "",
    areas: (row.specializations ?? row.practice_areas ?? []) as LawyerListing["areas"],
    phone: row.phone ?? undefined,
    email: row.email ?? undefined,
    calledYear: row.year_called ?? undefined,
    ghanaBarNumber: row.ghana_bar_number ?? undefined,
    userId: row.user_id ?? undefined,
    photoUrl: row.photo_url ?? undefined,
    verification: row.is_verified ? "verified" : "pending",
    createdAt: iso(row.created_at) ?? new Date().toISOString(),
    bio: row.bio ?? undefined,
    qualifications: row.qualifications ?? undefined,
    experienceYears: row.experience_years ?? undefined,
    contactAddress: row.contact_address ?? undefined,
    featuredUntil: iso(row.featured_until),
    featuredPaymentId: row.featured_payment_id ?? undefined,
  };
}

export async function listFeaturedLawyersSb(limit?: number): Promise<LawyerListing[]> {
  const now = new Date().toISOString();
  let query = svc()
    .from("lawyers")
    .select("*")
    .eq("is_verified", true)
    .gt("featured_until", now)
    .order("featured_until", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase lawyers read failed: ${error.message}`);
  return (data ?? []).map((l) => mapLawyerListing(l as LawyerRow));
}

export async function getLawyerListingSb(id: string): Promise<LawyerListing | undefined> {
  const { data, error } = await svc().from("lawyers").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Supabase lawyer read failed: ${error.message}`);
  return data ? mapLawyerListing(data as LawyerRow) : undefined;
}

export async function getLawyerListingForUserSb(userId: string): Promise<LawyerListing | undefined> {
  const { data, error } = await svc().from("lawyers").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`Supabase lawyer read failed: ${error.message}`);
  return data ? mapLawyerListing(data as LawyerRow) : undefined;
}

/** Lawyer profile self-service update (§7). Only the profile fields the
 *  form exposes are ever written. */
export async function updateLawyerProfileSb(
  userId: string,
  patch: Partial<{
    bio: string | null;
    qualifications: string[];
    experienceYears: number | null;
    contactAddress: string | null;
    phone: string | null;
    email: string | null;
  }>,
): Promise<void> {
  const update: Record<string, unknown> = {};
  if ("bio" in patch) update.bio = patch.bio ?? null;
  if (patch.qualifications !== undefined) update.qualifications = patch.qualifications;
  if ("experienceYears" in patch) update.experience_years = patch.experienceYears ?? null;
  if ("contactAddress" in patch) update.contact_address = patch.contactAddress ?? null;
  if ("phone" in patch) update.phone = patch.phone ?? null;
  if ("email" in patch) update.email = patch.email ?? null;
  if (!Object.keys(update).length) return;
  const { error } = await svc().from("lawyers").update(update).eq("user_id", userId);
  if (error) throw new Error(`Supabase lawyer profile update failed: ${error.message}`);
}

/** Featured window (§8) — set/cleared after a successful PayBay payment
 *  or an admin action. */
export async function setLawyerFeaturedSb(
  lawyerId: string,
  patch: { featuredUntil: string | null; featuredPaymentId: string | null },
): Promise<void> {
  const { error } = await svc()
    .from("lawyers")
    .update({
      featured_until: patch.featuredUntil ? new Date(patch.featuredUntil).toISOString() : null,
      featured_payment_id: patch.featuredPaymentId,
    })
    .eq("id", lawyerId);
  if (error) throw new Error(`Supabase lawyer featured update failed: ${error.message}`);
}
