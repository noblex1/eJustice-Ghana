import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DemoDB } from "@/lib/demo/seed";
import { buildSeed } from "@/lib/demo/seed";
import { toCourtDateInput } from "@/lib/court-notices";
import { PermissionError } from "@/lib/permissions";

const mocks = vi.hoisted(() => ({
  db: undefined as unknown,
  sendEmail: vi.fn(),
  requireRole: vi.fn(),
  audit: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireRole: mocks.requireRole }));
vi.mock("@/lib/audit", () => ({ writeAudit: mocks.audit }));
vi.mock("@/lib/email", () => ({ sendCourtNoticeEmail: mocks.sendEmail }));
vi.mock("@/lib/supabase/server", () => ({
  isSupabaseDataMode: () => false,
  serviceSupabase: () => {
    throw new Error("The demo action test must not call Supabase.");
  },
}));
vi.mock("@/lib/demo/store", () => ({
  getDB: () => mocks.db as DemoDB,
  withDB: <T,>(fn: (db: DemoDB) => T): T => fn(mocks.db as DemoDB),
}));

import { createCourtNoticeAction } from "./court-notice-actions";

function db(): DemoDB {
  return mocks.db as DemoDB;
}

function form(courtId: string, courtDate: string, nextSittingAt: string): FormData {
  const data = new FormData();
  data.set("courtId", courtId);
  data.set("courtDate", courtDate);
  data.set("reason", "judge_unavailable");
  data.set("message", "The presiding judge is on official duties. Please do not attend.");
  data.set("nextSittingAt", nextSittingAt);
  return data;
}

describe("createCourtNoticeAction", () => {
  let courtDate: string;
  let nextSittingAt: string;

  beforeEach(() => {
    mocks.db = buildSeed();
    const hearing = db().hearings.find((h) => h.id === "h-1")!;
    courtDate = toCourtDateInput(new Date(hearing.startsAt));
    const next = new Date(hearing.startsAt);
    next.setDate(next.getDate() + 7);
    nextSittingAt = toCourtDateInput(next);
    mocks.requireRole.mockReset();
    mocks.sendEmail.mockReset();
    mocks.audit.mockReset();
    mocks.requireRole.mockResolvedValue({
      ...db().profiles.find((p) => p.id === "u-reg-kum")!,
      passwordHash: undefined,
    });
    mocks.sendEmail.mockResolvedValue("demo-outbox");
  });

  it("persists the notice, alerts, email results and vacated sittings after delivery", async () => {
    const result = await createCourtNoticeAction({}, form("c-kum-hi", courtDate, nextSittingAt));
    if (!result.ok) throw new Error(result.error);

    expect(db().courtNotices).toHaveLength(1);
    const notice = db().courtNotices[0]!;
    expect(notice.courtId).toBe("c-kum-hi");
    expect(notice.recipientCount).toBe(2); // Efua plus the defendant with no email.
    expect(notice.emailSentCount).toBe(1);
    expect(notice.missingEmailCount).toBe(1);
    expect(db().hearings.find((h) => h.id === "h-1")?.status).toBe("vacated");
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);

    const sent = db().courtNoticeRecipients.find((r) => r.userId === "u-party-efua")!;
    expect(sent.emailStatus).toBe("sent");
    expect(sent.sentAt).toBeDefined();
    const notification = db().notifications.find((n) => n.userId === "u-party-efua" && n.type === "court_notice");
    expect(notification?.link).toBe(`/portal/notices/${notice.id}`);
    expect(notification?.body).toContain("EJ-2026-000002");
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "court_notice.published" }));
  });

  it("does not repeat emails when the same court/date notice is submitted twice", async () => {
    const first = await createCourtNoticeAction({}, form("c-kum-hi", courtDate, nextSittingAt));
    expect(first.ok).toBe(true);
    const second = await createCourtNoticeAction({}, form("c-kum-hi", courtDate, nextSittingAt));
    expect(second.error).toMatch(/active notice already exists/i);
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
    expect(db().courtNotices).toHaveLength(1);
  });

  it("refuses a registrar publishing for another court", async () => {
    mocks.requireRole.mockResolvedValue({
      ...db().profiles.find((p) => p.id === "u-reg-acc")!,
      passwordHash: undefined,
    });
    await expect(
      createCourtNoticeAction({}, form("c-kum-hi", courtDate, nextSittingAt)),
    ).rejects.toBeInstanceOf(PermissionError);
    expect(db().courtNotices).toHaveLength(0);
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("keeps delivery evidence when an email provider fails", async () => {
    mocks.sendEmail.mockRejectedValue(new Error("Brevo unavailable"));
    const result = await createCourtNoticeAction({}, form("c-kum-hi", courtDate, nextSittingAt));
    expect(result.ok).toBe(true);
    expect(db().courtNotices[0]?.emailFailedCount).toBe(1);
    expect(
      db().courtNoticeRecipients.find((r) => r.userId === "u-party-efua")?.emailError,
    ).toBe("Brevo unavailable");
  });
});
