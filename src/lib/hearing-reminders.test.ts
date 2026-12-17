import { describe, expect, it } from "vitest";

import { buildSeed } from "./demo/seed";
import {
  accraDateInput,
  collectDueReminderUnits,
  dateInputPlusDays,
  dueReminderKinds,
  groupReminderUnits,
  listWindowSittings,
  recipientKeyOf,
  reminderUnitKey,
  type ReminderUnit,
} from "./hearing-reminders";

const at = (iso: string): Date => new Date(iso);

describe("Ghana calendar helpers", () => {
  it("dates instants in Africa/Accra regardless of the server timezone", () => {
    expect(accraDateInput(at("2026-12-02T23:30:00Z"))).toBe("2026-12-02");
    expect(accraDateInput(at("2026-12-03T00:15:00Z"))).toBe("2026-12-03");
    expect(dateInputPlusDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("dueReminderKinds", () => {
  const config = { dayBeforeHour: 9, morningOfHour: 7 };

  it("nudges the day before from the configured morning hour", () => {
    expect(dueReminderKinds(at("2026-12-02T09:30:00Z"), at("2026-12-03T10:00:00Z"), config)).toEqual([
      "day_before",
    ]);
    expect(dueReminderKinds(at("2026-12-02T08:30:00Z"), at("2026-12-03T10:00:00Z"), config)).toEqual([]);
    // A sitting tomorrow still counts tomorrow late in the evening.
    expect(dueReminderKinds(at("2026-12-02T23:30:00Z"), at("2026-12-03T23:59:00Z"), config)).toEqual([
      "day_before",
    ]);
  });

  it("nudges the morning of the sitting before it starts", () => {
    expect(dueReminderKinds(at("2026-12-02T07:30:00Z"), at("2026-12-02T15:00:00Z"), config)).toEqual([
      "morning_of",
    ]);
    expect(dueReminderKinds(at("2026-12-02T06:30:00Z"), at("2026-12-02T15:00:00Z"), config)).toEqual([]);
    // After the sitting started, reminding is pointless and confusing.
    expect(dueReminderKinds(at("2026-12-02T15:30:00Z"), at("2026-12-02T15:00:00Z"), config)).toEqual([]);
  });

  it("ignores sittings beyond tomorrow", () => {
    expect(dueReminderKinds(at("2026-12-02T09:30:00Z"), at("2026-12-04T10:00:00Z"), config)).toEqual([]);
  });
});

describe("reminder window resolution", () => {
  it("covers platform hearings, linked registry entries and counsel; skips notice-covered and unlinked sittings", () => {
    const source = buildSeed();
    const now = at("2026-12-02T09:30:00Z");

    const kase = source.cases.find((c) => c.id === "cs-0002")!;
    kase.parties[0]!.repLawyerId = "u-lawyer";
    kase.parties[0]!.repLawyerStatus = "active";

    const hearing = source.hearings.find((h) => h.id === "h-1")!;
    hearing.startsAt = "2026-12-03T10:00:00.000Z"; // tomorrow, Kumasi High Court
    // The seeded test hearing is "tomorrow" relative to the real clock — move
    // it out of the fixed window so this test is date-independent.
    const testHearing = source.hearings.find((h) => h.id === "h-test-notice")!;
    testHearing.startsAt = "2026-12-20T10:00:00.000Z";

    // A hearing at another court, covered by an active court-not-sitting
    // notice for that court and date — no reminder may go out. (Notices
    // block the whole court and date, so this one must sit elsewhere.)
    const covered = {
      ...hearing,
      id: "h-covered",
      courtId: "c-acc-hi",
      startsAt: "2026-12-03T13:00:00.000Z",
    };
    source.hearings.push(covered);
    const blocked = new Set([`c-acc-hi::2026-12-03`]);

    // Registry schedule entry linked to a platform case by reference.
    const entry = source.scheduledHearings[0]!;
    entry.published = true;
    entry.courtId = "c-kum-hi";
    entry.courtName = "High Court, Kumasi";
    entry.caseRef = "EJ-2026-000002";
    entry.scheduledAt = "2026-12-03T11:30:00.000Z";

    const sittings = listWindowSittings(source, { now, blockedCourtDates: blocked });
    expect(sittings.map((s) => s.sitting.id)).toEqual(["h-1", entry.id, "h-covered"]);
    const coveredRow = sittings.find((s) => s.sitting.id === "h-covered");
    expect(coveredRow?.coveredByNotice).toBe(true);
    expect(coveredRow?.kinds).toEqual([]);

    const hearingRow = sittings.find((s) => s.sitting.id === "h-1")!;
    expect(hearingRow.recipients.map((r) => r.userId)).toEqual(
      expect.arrayContaining(["u-party-efua", "u-lawyer"]),
    );

    const collected = collectDueReminderUnits(source, { now, blockedCourtDates: blocked });
    expect(collected.dueSittings).toBe(2); // hearing + linked registry entry
    expect(collected.dueKindsBySitting.get("h-1")).toEqual(["day_before"]);
    const efuaUnits = collected.units.filter((u) => u.recipient.userId === "u-party-efua");
    expect(efuaUnits.map((u) => u.sitting.id).sort()).toEqual(["h-1", entry.id].sort());

    // Already-delivered units never repeat.
    const sentKey = reminderUnitKey(efuaUnits[0]!);
    const second = collectDueReminderUnits(source, {
      now,
      blockedCourtDates: blocked,
      alreadySentKeys: new Set([sentKey]),
    });
    expect(second.units.filter((u) => reminderUnitKey(u) === sentKey)).toHaveLength(0);
  });
});

describe("one email per person per kind", () => {
  const unit = (id: string, email: string): ReminderUnit => ({
    kind: "day_before",
    sitting: {
      id,
      sittingKind: "case_hearing",
      caseReference: `EJ-${id}`,
      caseTitle: "Matter",
      courtName: "High Court, Accra",
      startsAt: "2026-12-03T10:00:00.000Z",
      location: "Court 1",
      hearingType: "mention",
    },
    recipient: { userId: "u-lawyer", name: "Counsel", role: "Counsel", email },
    recipientKey: recipientKeyOf({ userId: "u-lawyer", name: "Counsel", role: "Counsel", email }),
  });

  it("merges every due sitting into a single message", () => {
    const jobs = groupReminderUnits([unit("h-1", "counsel@example.com"), unit("h-2", "counsel@example.com")]);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]!.sittings.map((s) => s.id)).toEqual(["h-1", "h-2"]);
  });

  it("separates kinds so the morning nudge is its own message", () => {
    const jobs = groupReminderUnits([
      unit("h-1", "counsel@example.com"),
      { ...unit("h-1", "counsel@example.com"), kind: "morning_of" },
    ]);
    expect(jobs).toHaveLength(2);
    expect(jobs.map((j) => j.kind).sort()).toEqual(["day_before", "morning_of"]);
  });
});
