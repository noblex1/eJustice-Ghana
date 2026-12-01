import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DemoDB } from "@/lib/demo/seed";
import { buildSeed } from "@/lib/demo/seed";

const mocks = vi.hoisted(() => ({
  db: undefined as unknown,
  sendEmail: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/email", () => ({ sendHearingReminderEmail: mocks.sendEmail }));
vi.mock("@/lib/supabase/server", () => ({
  isSupabaseDataMode: () => false,
  serviceSupabase: () => {
    throw new Error("The demo reminder sweep must not call Supabase.");
  },
}));
vi.mock("@/lib/demo/store", () => ({
  getDB: () => mocks.db as DemoDB,
  withDB: <T,>(fn: (db: DemoDB) => T): T => fn(mocks.db as DemoDB),
}));

import { runHearingReminderSweep } from "./hearing-reminder-runner";

function db(): DemoDB {
  return mocks.db as DemoDB;
}

/** Fixed clock: Wednesday 2 December 2026, 09:30 Ghana time. */
const NOW = new Date("2026-12-02T09:30:00Z");

function seedDueSitting(): void {
  const hearing = db().hearings.find((h) => h.id === "h-test-notice")!;
  hearing.startsAt = "2026-12-03T10:00:00.000Z"; // tomorrow at 10:00
}

describe("runHearingReminderSweep", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    mocks.db = buildSeed();
    seedDueSitting();
    mocks.sendEmail.mockReset();
    mocks.sendEmail.mockResolvedValue("demo-outbox");
    for (const key of ["HEARING_REMINDER_DAY_BEFORE_HOUR", "HEARING_REMINDER_MORNING_OF_HOUR"]) {
      delete process.env[key];
    }
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("emails every reachable recipient once and records evidence for all", async () => {
    const summary = await runHearingReminderSweep();
    if (!summary) throw new Error("sweep returned nothing");

    expect(summary.dueSittings).toBe(1);
    expect(summary.newReminders).toBe(2); // claimant + defendant without email
    expect(summary.emailsSent).toBe(1);
    expect(summary.sent).toBe(1);
    expect(summary.skipped).toBe(1);

    const rows = db().hearingReminders;
    expect(rows).toHaveLength(2);
    const sentRow = rows.find((r) => r.userId === "u-test-party")!;
    expect(sentRow.status).toBe("sent");
    expect(sentRow.kind).toBe("day_before");
    expect(sentRow.sentAt).toBeDefined();
    const skippedRow = rows.find((r) => !r.userId)!;
    expect(skippedRow.status).toBe("skipped");
    expect(skippedRow.emailError).toContain("No email address");

    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
    const payload = mocks.sendEmail.mock.calls[0]![0] as {
      kind: string;
      to: string;
      matters: Array<{ reference: string }>;
    };
    expect(payload.kind).toBe("day_before");
    expect(payload.to).toBe("mrgem156@gmail.com");
    expect(payload.matters.map((m) => m.reference)).toEqual(["EJ-2026-TEST-001"]);
  });

  it("never duplicates a nudge on repeated sweeps", async () => {
    await runHearingReminderSweep();
    const second = await runHearingReminderSweep();

    expect(second.newReminders).toBe(0);
    expect(second.emailsSent).toBe(0);
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
    expect(db().hearingReminders).toHaveLength(2);
  });

  it("retries failed deliveries automatically on the next sweep", async () => {
    mocks.sendEmail.mockRejectedValueOnce(new Error("Brevo unavailable"));
    const first = await runHearingReminderSweep();
    expect(first.failed).toBe(1);
    expect(first.sent).toBe(0);
    const failedRow = db().hearingReminders.find((r) => r.userId === "u-test-party")!;
    expect(failedRow.status).toBe("failed");

    const second = await runHearingReminderSweep();
    expect(second.newReminders).toBe(0); // retry reuses the existing row
    expect(second.emailsSent).toBe(1);
    expect(second.sent).toBe(1);
    expect(db().hearingReminders.find((r) => r.userId === "u-test-party")?.status).toBe("sent");
    expect(db().hearingReminders).toHaveLength(2);
  });

  it("suppresses reminders for sittings covered by an active no-sitting notice", async () => {
    db().courtNotices.push({
      id: "cn-block",
      reference: "CN-2026-000001",
      courtId: "c-acc-hi",
      courtName: "High Court, Accra",
      courtDate: "2026-12-03",
      reason: "judge_unavailable",
      message: "The court will not sit on this date.",
      wholeCourt: true,
      affectedSittingIds: ["h-test-notice"],
      affectedCaseIds: ["cs-test-notice"],
      published: true,
      createdById: "u-reg-acc",
      createdByName: "Yaw Boateng",
      createdAt: "2026-12-02T08:00:00.000Z",
      recipientCount: 0,
      emailSentCount: 0,
      emailFailedCount: 0,
      missingEmailCount: 0,
    });

    const summary = await runHearingReminderSweep();
    expect(summary.dueSittings).toBe(0);
    expect(summary.newReminders).toBe(0);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
    expect(db().hearingReminders).toHaveLength(0);
  });

  it("sends the morning-of nudge on the day of the sitting", async () => {
    vi.setSystemTime(new Date("2026-12-03T07:30:00Z")); // sitting day, 07:30
    const summary = await runHearingReminderSweep();

    expect(summary.dueSittings).toBe(1);
    expect(summary.sent).toBe(1);
    const row = db().hearingReminders.find((r) => r.userId === "u-test-party")!;
    expect(row.kind).toBe("morning_of");
    expect(row.status).toBe("sent");
  });
});
