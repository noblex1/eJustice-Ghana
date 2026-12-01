import { describe, expect, it } from "vitest";

import { buildSeed } from "./demo/seed";
import {
  findAffectedSittings,
  formatCourtDate,
  groupNoticeRecipients,
  parseExtraRecipients,
  recipientsForCase,
  toCourtDateInput,
  type AffectedSitting,
} from "./court-notices";

describe("court notice recipient parsing", () => {
  it("accepts all documented formats and reports invalid lines", () => {
    const result = parseExtraRecipients(
      "Nana Abafo <Counsel@Example.com>\nparty@example.com\nAma | ama@example.com | 024 000 0000\nnot-an-email",
    );
    expect(result.recipients).toEqual([
      { name: "Nana Abafo", email: "counsel@example.com" },
      { name: "party@example.com", email: "party@example.com" },
      { name: "Ama", email: "ama@example.com", phone: "024 000 0000" },
    ]);
    expect(result.invalid).toEqual(["not-an-email"]);
  });
});

describe("affected sittings", () => {
  it("includes scheduled platform hearings and linked registry entries on the court date", () => {
    const source = buildSeed();
    const hearing = source.hearings.find((h) => h.id === "h-1")!;
    const courtDate = toCourtDateInput(new Date(hearing.startsAt));
    source.cases.find((c) => c.id === "cs-0002")!.parties[0]!.repLawyerId = "u-lawyer";
    source.cases.find((c) => c.id === "cs-0002")!.parties[0]!.repLawyerStatus = "active";
    source.hearings.push({
      ...hearing,
      id: "h-another-day",
      startsAt: new Date(new Date(hearing.startsAt).getTime() + 86_400_000).toISOString(),
    });
    source.scheduledHearings.push({
      ...source.scheduledHearings[0]!,
      id: "sh-linked",
      courtId: "c-kum-hi",
      courtName: "High Court, Kumasi",
      caseRef: "EJ-2026-000002",
      scheduledAt: hearing.startsAt,
      status: "scheduled",
    });

    const sittings = findAffectedSittings(source, {
      courtId: "c-kum-hi",
      courtName: "High Court, Kumasi",
      courtDate,
    });

    expect(sittings.map((s) => s.id)).toEqual(["h-1", "sh-linked"]);
    const recipients = sittings[0]!.recipients;
    expect(recipients.map((r) => r.userId)).toContain("u-party-efua");
    expect(recipients.map((r) => r.userId)).toContain("u-lawyer");
    expect(recipients.find((r) => r.name === "Yaw Osei (demo)")?.email).toBeUndefined();
    expect(formatCourtDate(courtDate)).toMatch(/^\w+, \d{1,2} \w+ \d{4}$/);
  });

  it("returns the recorded email of an unregistered litigant", () => {
    const source = buildSeed();
    const kase = source.cases.find((c) => c.id === "cs-0002")!;
    kase.parties[1]!.email = "outside-litigant@example.com";
    const recipients = recipientsForCase(source, kase);
    expect(recipients.find((r) => r.name === "Yaw Osei (demo)")?.email).toBe(
      "outside-litigant@example.com",
    );
  });
});

describe("recipient grouping", () => {
  const sitting = (id: string, reference: string): AffectedSitting => ({
    kind: "case_hearing",
    id,
    caseReference: reference,
    caseTitle: `Matter ${reference}`,
    courtName: "High Court, Accra",
    startsAt: "2026-12-01T09:00:00.000Z",
    location: "Court 1",
    hearingType: "mention",
    recipients: [{ userId: "u-lawyer", name: "Counsel", role: "Counsel", email: "counsel@example.com" }],
  });

  it("sends one email with every affected matter instead of duplicate emails", () => {
    const groups = groupNoticeRecipients(
      [sitting("h-1", "EJ-1"), sitting("h-2", "EJ-2")],
      [{ name: "Counsel duplicate", email: "COUNSEL@example.com" }],
    );
    expect(groups).toHaveLength(1);
    // The additional registry recipient has the same address but no user id;
    // both entries should merge on the normalised email.
    expect(groups[0]?.matters.map((m) => m.reference)).toEqual(["EJ-1", "EJ-2"]);
    expect(groups[0]?.email).toBe("counsel@example.com");
  });
});
