import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";

import type { DemoDB } from "@/lib/demo/seed";
import { buildSeed } from "@/lib/demo/seed";

const mocks = vi.hoisted(() => ({
  db: undefined as unknown,
  requireUser: vi.fn(),
  audit: vi.fn(),
  notifyMany: vi.fn(),
  revalidatePath: vi.fn(),
  uploadsDir: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireUser: mocks.requireUser }));
vi.mock("@/lib/audit", () => ({
  writeAudit: mocks.audit,
  notifyMany: mocks.notifyMany,
}));
vi.mock("@/lib/demo/store", () => ({
  getDB: () => mocks.db as DemoDB,
  withDB: <T,>(fn: (db: DemoDB) => T): T => fn(mocks.db as DemoDB),
  uploadsDir: mocks.uploadsDir,
}));

import { addCaseDocumentAction, submitFilingAction } from "./case-actions";

function db(): DemoDB {
  return mocks.db as DemoDB;
}

const claimPayload = {
  claimant: {
    fullName: "Efua Darko",
    email: "party.efua@ejustice.demo",
    phone: "024 123 4567",
    address: "8 Harper Road, Adum, Kumasi",
  },
  defendant: {
    fullName: "Test Defendant Ltd",
    address: "1 Test Lane, Accra",
    email: "",
  },
  claim: {
    courtId: "c-kum-hi",
    title: "Unpaid invoice claim",
    amountClaimed: "1500",
    description:
      "The defendant has failed to pay an invoice for services delivered in June 2026 despite repeated demands.",
  },
};

describe("guided filing actions", () => {
  let uploads: string;

  beforeEach(() => {
    mocks.db = buildSeed();
    uploads = fs.mkdtempSync(path.join(os.tmpdir(), "ejustice-uploads-"));
    mocks.uploadsDir.mockReturnValue(uploads);
    mocks.requireUser.mockResolvedValue({
      ...db().profiles.find((p) => p.id === "u-party-efua")!,
      passwordHash: undefined,
    });
    mocks.audit.mockReset();
    mocks.notifyMany.mockReset();
    mocks.revalidatePath.mockReset();
  });

  afterEach(() => {
    fs.rmSync(uploads, { recursive: true, force: true });
  });

  it("submits a filing and saves its optional supporting document in one action", async () => {
    const before = db().cases.length;
    const file = new File(["%PDF-1.4 test"], "claim-form.pdf", {
      type: "application/pdf",
    });

    const result = await submitFilingAction({
      ...claimPayload,
      document: { name: "Claim form", kind: "pleadings", file },
    });

    expect(result.ok).toBe(true);
    expect(result.values?.reference).toMatch(/^EJ-\d{4}-\d{6}$/);
    expect(db().cases).toHaveLength(before + 1);

    const kase = db().cases.find((c) => c.id === result.values?.caseId);
    expect(kase?.title).toBe("Unpaid invoice claim");
    expect(kase?.filedById).toBe("u-party-efua");

    const doc = db().documents.find((d) => d.caseId === kase?.id);
    expect(doc?.name).toBe("Claim form");
    expect(doc?.mime).toBe("application/pdf");
    expect(doc?.size).toBe(file.size);
    expect(result.values?.documentId).toBe(doc?.id);
    expect(doc?.storagePath).toBeTruthy();
    expect(fs.existsSync(path.join(uploads, doc!.storagePath))).toBe(true);
  });

  it("still accepts a filing with no document", async () => {
    const before = db().documents.length;
    const result = await submitFilingAction({ ...claimPayload, document: null });

    expect(result.ok).toBe(true);
    expect(result.values?.documentId).toBeUndefined();
    expect(db().documents).toHaveLength(before);
  });

  it("rejects an unsupported attachment before creating the case", async () => {
    const before = db().cases.length;
    const file = new File(["plain text"], "notes.txt", { type: "text/plain" });

    const result = await submitFilingAction({
      ...claimPayload,
      document: { name: "Notes", kind: "other", file },
    });

    expect(result.ok).not.toBe(true);
    expect(result.fieldErrors?.file).toMatch(/Allowed file types/);
    expect(db().cases).toHaveLength(before);
  });

  it("returns a clean error instead of throwing when the case is not found", async () => {
    const data = new FormData();
    data.set("caseId", "cs-does-not-exist");
    data.set("name", "Bundle");
    data.set("kind", "evidence");
    data.set("file", new File(["%PDF-1.4"], "bundle.pdf", { type: "application/pdf" }));

    const result = await addCaseDocumentAction(data);
    expect(result.ok).not.toBe(true);
    expect(result.error).toMatch(/could not be found/);
  });
});
