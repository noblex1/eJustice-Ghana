import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Supabase-branch coverage without a live project (this machine has no
 * Docker/Postgres and the configured Supabase URL does not resolve).
 *
 * An in-memory PostgREST fake implements the exact filter/upsert semantics
 * the data layers rely on (eq/neq/in/gte/gt/lt/is/order/limit/maybeSingle,
 * insert, upsert with onConflict+ignoreDuplicates, update). Both feature
 * branches — court-not-sitting notices and hearing reminders — are then
 * driven end-to-end in SUPABASE_DATA_MODE=supabase, so the row mapping,
 * dedupe keys, retry logic and delivery writes are all executed for real.
 */

const mocks = vi.hoisted(() => ({
  sendCourtNoticeEmail: vi.fn(),
  sendHearingReminderEmail: vi.fn(),
  requireRole: vi.fn(),
  writeAudit: vi.fn(),
  db: undefined as unknown,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRole: mocks.requireRole }));
vi.mock("@/lib/audit", () => ({ writeAudit: mocks.writeAudit }));
vi.mock("@/lib/email", () => ({
  sendCourtNoticeEmail: mocks.sendCourtNoticeEmail,
  sendHearingReminderEmail: mocks.sendHearingReminderEmail,
}));
vi.mock("@/lib/supabase/server", () => ({
  isSupabaseDataMode: () => true,
  serviceSupabase: () => mocks.db as FakeDb,
}));

import { createCourtNoticeAction } from "@/app/actions/court-notice-actions";
import { runHearingReminderSweep } from "@/lib/hearing-reminder-runner";
import {
  getPortalCourtNotice,
  getRegistryCourtNotice,
  hasActiveCourtNotice,
  listPublicCourtNotices,
  listRegistryCourtNotices,
  nextCourtNoticeReference,
  withdrawCourtNotice,
} from "@/lib/court-notice-data";

/* ------------------------------------------------------------------ */
/* In-memory PostgREST fake                                            */

type Row = Record<string, unknown>;

type QueryResult = { data: Row[] | Row | null; error: { message: string } | null };

type Mode = "select" | "insert" | "upsert" | "update";

class FakeBuilder {
  private filters: Array<(row: Row) => boolean> = [];
  private sort: { column: string; asc: boolean } | null = null;
  private limitCount: number | null = null;
  private mode: Mode = "select";
  private payload: Row | Row[] | null = null;
  private upsertOpts: { onConflict?: string; ignoreDuplicates?: boolean } = {};
  private wantsSelect = false;

  constructor(private db: FakeDb, private table: string) {}

  select(columns?: string): this {
    // The fake always returns full rows; the column list is PostgREST's job.
    void columns;
    this.wantsSelect = true;
    return this;
  }
  insert(payload: Row | Row[]): this {
    this.mode = "insert";
    this.payload = payload;
    return this;
  }
  upsert(
    payload: Row | Row[],
    opts: { onConflict?: string; ignoreDuplicates?: boolean } = {},
  ): this {
    this.mode = "upsert";
    this.payload = payload;
    this.upsertOpts = opts;
    return this;
  }
  update(patch: Row): this {
    this.mode = "update";
    this.payload = patch;
    return this;
  }
  eq(column: string, value: unknown): this {
    this.filters.push((row) => row[column] === value);
    return this;
  }
  neq(column: string, value: unknown): this {
    this.filters.push((row) => row[column] !== value);
    return this;
  }
  in(column: string, values: unknown[]): this {
    this.filters.push((row) => values.includes(row[column] as unknown));
    return this;
  }
  gte(column: string, value: unknown): this {
    this.filters.push((row) => String(row[column] ?? "") >= String(value));
    return this;
  }
  gt(column: string, value: unknown): this {
    this.filters.push((row) => String(row[column] ?? "") > String(value));
    return this;
  }
  lt(column: string, value: unknown): this {
    this.filters.push((row) => String(row[column] ?? "") < String(value));
    return this;
  }
  is(column: string, value: unknown): this {
    this.filters.push((row) => row[column] === value);
    return this;
  }
  order(column: string, opts?: { ascending?: boolean }): this {
    this.sort = { column, asc: opts?.ascending ?? true };
    return this;
  }
  limit(count: number): this {
    this.limitCount = count;
    return this;
  }
  maybeSingle(): Promise<QueryResult> {
    const rows = this.matchingRows();
    return Promise.resolve({ data: rows[0] ?? null, error: null });
  }

  private matchingRows(): Row[] {
    const rows = this.db.tables[this.table] ?? [];
    let out = rows.filter((row) => this.filters.every((f) => f(row)));
    if (this.sort) {
      const { column, asc } = this.sort;
      out = [...out].sort((a, b) =>
        asc
          ? String(a[column]).localeCompare(String(b[column]))
          : String(b[column]).localeCompare(String(a[column])),
      );
    }
    if (this.limitCount !== null) out = out.slice(0, this.limitCount);
    return out;
  }

  private exec(): Promise<QueryResult> {
    if (this.mode === "select") {
      return Promise.resolve({ data: this.matchingRows(), error: null });
    }
    if (this.mode === "insert") {
      const rows = (Array.isArray(this.payload) ? this.payload : [this.payload!]).map(
        (row) => ({ ...row }),
      );
      (this.db.tables[this.table] ??= []).push(...rows);
      return Promise.resolve({ data: rows, error: null });
    }
    if (this.mode === "update") {
      for (const row of this.matchingRows()) Object.assign(row, this.payload);
      return Promise.resolve({ data: null, error: null });
    }
    // upsert: honour onConflict + ignoreDuplicates exactly like PostgREST.
    const rows = (Array.isArray(this.payload) ? this.payload : [this.payload!]).map(
      (row) => ({ ...row }),
    );
    const conflictColumns = (this.upsertOpts.onConflict ?? "")
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    const table = (this.db.tables[this.table] ??= []);
    const inserted: Row[] = [];
    for (const row of rows) {
      const duplicate = table.find((existing) =>
        conflictColumns.every((column) => existing[column] === row[column]),
      );
      if (duplicate) {
        if (this.upsertOpts.ignoreDuplicates) continue;
        Object.assign(duplicate, row);
      } else {
        table.push(row);
        inserted.push(row);
      }
    }
    return Promise.resolve({ data: this.wantsSelect ? inserted : rows, error: null });
  }

  then(
    onFulfilled: (value: QueryResult) => unknown,
    onRejected?: (reason: unknown) => unknown,
  ): Promise<unknown> {
    return this.exec().then(onFulfilled, onRejected);
  }
}

class FakeDb {
  tables: Record<string, Row[]> = {};
  private sequence = 0;

  from(table: string): FakeBuilder {
    return new FakeBuilder(this, table);
  }

  rpc(name: string): { data: string; error: null } {
    void name; // only next_court_notice_reference is ever requested
    this.sequence += 1;
    return {
      data: `CN-2026-${String(this.sequence).padStart(6, "0")}`,
      error: null,
    };
  }
}

/* ------------------------------------------------------------------ */
/* Seed data (snake_case, as PostgREST rows)                           */

const NOW = new Date("2026-12-02T09:30:00Z");

function seedFakeDb(): FakeDb {
  const db = new FakeDb();
  db.tables = {
    courts: [
      {
        id: "c-acc-hi",
        name: "High Court, Accra",
        type: "High Court",
        region: "Greater Accra",
        district: "Accra Metropolitan",
        created_at: "2026-01-01T00:00:00Z",
      },
    ],
    profiles: [
      {
        id: "u-party-efua",
        email: "party.efua@ejustice.demo",
        full_name: "Efua Darko",
        role: "party",
        court_id: null,
        phone: "055 000 0002",
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
      },
      {
        id: "u-lawyer",
        email: "counsel.abafo@ejustice.demo",
        full_name: "Nana A. Abafo (Esq.)",
        role: "lawyer",
        court_id: null,
        phone: "030 111 0011",
        status: "active",
        created_at: "2026-01-01T00:00:00Z",
      },
    ],
    cases: [
      {
        id: "cs-0002",
        reference: "EJ-2026-000002",
        case_type: "civil-debt-recovery",
        court_id: "c-acc-hi",
        title: "Recovery of rent arrears — Adum property",
        status: "accepted",
        filed_by_id: "u-party-efua",
        amount_claimed: 7200,
        description: "Demo case seeded for the Supabase branch tests.",
        corrections_note: null,
        assigned_judge_id: null,
        created_at: "2026-11-01T00:00:00Z",
        updated_at: "2026-11-01T00:00:00Z",
        case_parties: [
          {
            id: "cp-1",
            case_id: "cs-0002",
            user_id: "u-party-efua",
            party_role: "claimant",
            full_name: "Efua Darko",
            is_registered: true,
            address: "8 Harper Road, Adum",
            email: "party.efua@ejustice.demo",
            phone: "055 000 0002",
            rep_lawyer_id: "u-lawyer",
            rep_lawyer_status: "active",
          },
          {
            id: "cp-2",
            case_id: "cs-0002",
            user_id: null,
            party_role: "defendant",
            full_name: "Yaw Osei",
            is_registered: false,
            address: "8 Harper Road, Adum",
            email: null,
            phone: null,
            rep_lawyer_id: null,
            rep_lawyer_status: null,
          },
        ],
      },
    ],
    hearings: [
      {
        id: "h-1",
        case_id: "cs-0002",
        court_id: "c-acc-hi",
        starts_at: "2026-12-03T10:00:00.000Z",
        duration_minutes: 60,
        type: "directions",
        status: "scheduled",
        location: "Court 1, High Court, Accra",
        note: null,
        is_public: true,
        created_at: "2026-11-20T00:00:00Z",
        updated_at: "2026-11-20T00:00:00Z",
      },
    ],
    scheduled_hearings: [
      {
        id: "sh-1",
        court_id: "c-acc-hi",
        court_name: "High Court, Accra",
        region: "Greater Accra",
        location: "Court 1, High Court, Accra",
        case_ref: "EJ-2026-000002",
        case_title: "Recovery of rent arrears — Adum property",
        parties_info: "Efua Darko v. Yaw Osei",
        hearing_type: "Ruling",
        scheduled_at: "2026-12-03T11:30:00.000Z",
        status: "scheduled",
        source: "High Court Registry, Accra",
        note: null,
        published: true,
        added_by_id: "u-staff-1",
        added_by_name: "Kofi Amankwah",
        created_at: "2026-11-20T00:00:00Z",
        updated_at: "2026-11-20T00:00:00Z",
      },
    ],
    court_notices: [],
    court_notice_recipients: [],
    notifications: [],
    case_events: [],
    hearing_reminders: [],
    audit_events: [],
  };
  return db;
}

function registrar(): {
  id: string;
  email: string;
  fullName: string;
  role: "registrar";
  courtId: string;
  phone?: string;
  status: "active";
  createdAt: string;
} {
  return {
    id: "u-reg-acc",
    email: "registrar.accra@ejustice.demo",
    fullName: "Yaw Boateng",
    role: "registrar",
    courtId: "c-acc-hi",
    status: "active",
    createdAt: "2026-01-01T00:00:00Z",
  };
}

function noticeFormData(courtDate = "2026-12-03"): FormData {
  const data = new FormData();
  data.set("courtId", "c-acc-hi");
  data.set("courtDate", courtDate);
  data.set("reason", "judge_unavailable");
  data.set("message", "The presiding judge is on official duties. Please do not attend.");
  data.set("nextSittingAt", "2026-12-10");
  data.set("extraRecipients", "");
  return data;
}

function db(): FakeDb {
  return mocks.db as FakeDb;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  mocks.db = seedFakeDb();
  mocks.requireRole.mockReset();
  mocks.requireRole.mockResolvedValue(registrar());
  mocks.writeAudit.mockReset();
  mocks.sendCourtNoticeEmail.mockReset();
  mocks.sendCourtNoticeEmail.mockResolvedValue("demo-outbox");
  mocks.sendHearingReminderEmail.mockReset();
  mocks.sendHearingReminderEmail.mockResolvedValue("demo-outbox");
  for (const key of ["HEARING_REMINDER_DAY_BEFORE_HOUR", "HEARING_REMINDER_MORNING_OF_HOUR"]) {
    delete process.env[key];
  }
});

afterEach(() => {
  vi.useRealTimers();
});

/* ------------------------------------------------------------------ */

describe("Supabase branch — court-not-sitting notices", () => {
  it("generates references through the RPC", async () => {
    await expect(nextCourtNoticeReference()).resolves.toBe("CN-2026-000001");
    await expect(nextCourtNoticeReference()).resolves.toBe("CN-2026-000002");
  });

  it("publishes a notice end to end: recipients, alerts, cancelled sittings, evidence", async () => {
    const result = await createCourtNoticeAction({}, noticeFormData());
    if (!result.ok) throw new Error(result.error ?? "publish failed");

    // Notice row in snake_case with both affected sittings.
    expect(db().tables.court_notices).toHaveLength(1);
    const row = db().tables.court_notices[0]!;
    expect(row.court_id).toBe("c-acc-hi");
    expect(row.court_date).toBe("2026-12-03");
    expect(row.reason).toBe("judge_unavailable");
    expect((row.affected_sitting_ids as string[]).sort()).toEqual(["h-1", "sh-1"]);
    expect((row.affected_case_ids as string[])).toEqual(["cs-0002"]);

    // Affected sittings are vacated/cancelled so the public list agrees.
    expect(db().tables.hearings[0]!.status).toBe("vacated");
    expect(db().tables.scheduled_hearings[0]!.status).toBe("cancelled");

    // Three recipients (party, counsel, unregistered defendant), evidence
    // for each, in-app alerts for the two registered ones.
    expect(db().tables.court_notice_recipients).toHaveLength(3);
    const statuses = db()
      .tables.court_notice_recipients.map((r) => `${r.recipient_name}:${r.email_status}`)
      .sort();
    expect(statuses).toEqual([
      "Efua Darko:sent",
      "Nana A. Abafo (Esq.):sent",
      "Yaw Osei:skipped",
    ]);
    expect(db().tables.notifications).toHaveLength(2);
    expect(
      db().tables.notifications.every(
        (n) => n.link === `/portal/notices/${row.id}` && n.title === "No sitting — High Court, Accra",
      ),
    ).toBe(true);

    // Case timeline records the cancellation.
    expect(db().tables.case_events).toHaveLength(1);
    expect(db().tables.case_events[0]!.type).toBe("hearing_updated");
    expect(mocks.sendCourtNoticeEmail).toHaveBeenCalledTimes(2);
    expect(mocks.writeAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: "court_notice.published" }),
    );
  });

  it("blocks a duplicate active notice for the same court and date", async () => {
    await createCourtNoticeAction({}, noticeFormData());
    const second = await createCourtNoticeAction({}, noticeFormData());

    expect(second.ok).toBeUndefined();
    expect(second.error).toMatch(/active notice already exists/i);
    expect(db().tables.court_notices).toHaveLength(1);
    expect(db().tables.court_notice_recipients).toHaveLength(3);
    expect(mocks.sendCourtNoticeEmail).toHaveBeenCalledTimes(2);
    expect(await hasActiveCourtNotice("c-acc-hi", "2026-12-03")).toBe(true);
  });

  it("keeps email-failure evidence for manual follow-up", async () => {
    mocks.sendCourtNoticeEmail.mockRejectedValue(new Error("Brevo unavailable"));
    const result = await createCourtNoticeAction({}, noticeFormData());
    expect(result.ok).toBe(true);

    const failed = db().tables.court_notice_recipients.filter(
      (r) => r.email_status === "failed",
    );
    expect(failed).toHaveLength(2);
    expect(failed.every((r) => String(r.email_error).includes("Brevo unavailable"))).toBe(true);
    const notice = db().tables.court_notices[0]!;
    expect(notice.email_failed_count).toBe(2);
  });

  it("serves the public board, registry views and recipient-only portal access", async () => {
    await createCourtNoticeAction({}, noticeFormData());
    const noticeId = db().tables.court_notices[0]!.id as string;

    const publicBoard = await listPublicCourtNotices();
    expect(publicBoard.map((n) => n.id)).toEqual([noticeId]);

    const registry = await listRegistryCourtNotices(registrar());
    expect(registry).toHaveLength(1);

    const detail = await getRegistryCourtNotice(noticeId);
    expect(detail?.recipients).toHaveLength(3);
    expect(detail?.cases.map((c) => c.reference)).toEqual(["EJ-2026-000002"]);

    const efua = await getPortalCourtNotice(noticeId, "u-party-efua");
    expect(efua?.recipient.recipientName).toBe("Efua Darko");
    expect(efua?.cases.map((c) => c.reference)).toEqual(["EJ-2026-000002"]);
    // Another user with the same URL gets nothing.
    expect(await getPortalCourtNotice(noticeId, "u-stranger")).toBeNull();

    await withdrawCourtNotice(noticeId, "u-reg-acc");
    expect(await listPublicCourtNotices()).toHaveLength(0);
    // Withdrawn notices remain visible to the registry with their evidence.
    const withdrawn = await listRegistryCourtNotices(registrar());
    expect(withdrawn[0]!.withdrawnAt).toBeDefined();
  });
});

describe("Supabase branch — automatic hearing reminders", () => {
  it("sends one grouped email per person and records a row per sitting", async () => {
    const summary = await runHearingReminderSweep();

    // Two sittings (hearing + linked registry entry) × three recipients.
    expect(summary.dueSittings).toBe(2);
    expect(summary.newReminders).toBe(6);
    expect(summary.emailsSent).toBe(2); // Efua + counsel, matters merged.
    expect(summary.sent).toBe(4);
    expect(summary.skipped).toBe(2); // the defendant, twice.

    const rows = db().tables.hearing_reminders;
    expect(rows).toHaveLength(6);
    expect(rows.filter((r) => r.status === "sent")).toHaveLength(4);
    expect(rows.filter((r) => r.status === "skipped")).toHaveLength(2);
    expect(rows.every((r) => r.sent_at)).toBe(false); // skipped rows have none.
    expect(rows.filter((r) => r.status === "sent").every((r) => r.sent_at)).toBe(true);

    const payload = mocks.sendHearingReminderEmail.mock.calls[0]![0] as {
      kind: string;
      matters: Array<{ reference: string }>;
    };
    expect(payload.kind).toBe("day_before");
    expect(payload.matters.map((m) => m.reference)).toEqual([
      "EJ-2026-000002",
      "EJ-2026-000002",
    ]);
  });

  it("never duplicates on repeated sweeps (upsert dedupe on conflict columns)", async () => {
    await runHearingReminderSweep();
    const second = await runHearingReminderSweep();

    expect(second.newReminders).toBe(0);
    expect(second.emailsSent).toBe(0);
    expect(db().tables.hearing_reminders).toHaveLength(6);
    expect(mocks.sendHearingReminderEmail).toHaveBeenCalledTimes(2);
  });

  it("retries failed rows on the next sweep without inserting duplicates", async () => {
    mocks.sendHearingReminderEmail.mockRejectedValue(new Error("Brevo outage"));
    const first = await runHearingReminderSweep();
    expect(first.sent).toBe(0);
    expect(first.failed).toBe(4);
    expect(db().tables.hearing_reminders.filter((r) => r.status === "failed")).toHaveLength(4);

    mocks.sendHearingReminderEmail.mockResolvedValue("demo-outbox");
    const second = await runHearingReminderSweep();
    expect(second.newReminders).toBe(0); // the existing failed rows are reused
    expect(second.sent).toBe(4);
    expect(db().tables.hearing_reminders).toHaveLength(6); // still six, no dupes
    expect(db().tables.hearing_reminders.filter((r) => r.status === "sent")).toHaveLength(4);
  });

  it("suppresses reminders for sittings covered by an active no-sitting notice", async () => {
    db().tables.court_notices.push({
      id: "cn-block",
      reference: "CN-2026-000001",
      court_id: "c-acc-hi",
      court_name: "High Court, Accra",
      court_date: "2026-12-03",
      reason: "judge_unavailable",
      message: "The court will not sit on this date.",
      whole_court: true,
      affected_sitting_ids: ["h-1", "sh-1"],
      affected_case_ids: ["cs-0002"],
      published: true,
      created_by_id: "u-reg-acc",
      created_by_name: "Yaw Boateng",
      created_at: "2026-12-02T08:00:00Z",
      withdrawn_at: null,
      recipient_count: 0,
      email_sent_count: 0,
      email_failed_count: 0,
      missing_email_count: 0,
    });

    const summary = await runHearingReminderSweep();
    expect(summary.dueSittings).toBe(0);
    expect(summary.newReminders).toBe(0);
    expect(mocks.sendHearingReminderEmail).not.toHaveBeenCalled();
    expect(db().tables.hearing_reminders).toHaveLength(0);
  });

  it("sends the morning-of nudge on the day of the sitting", async () => {
    vi.setSystemTime(new Date("2026-12-03T07:30:00Z"));
    const summary = await runHearingReminderSweep();

    expect(summary.dueSittings).toBe(2);
    expect(summary.sent).toBe(4);
    const kinds = new Set(
      db().tables.hearing_reminders.map((r) => r.kind as string),
    );
    expect(kinds).toEqual(new Set(["morning_of"]));
  });
});
