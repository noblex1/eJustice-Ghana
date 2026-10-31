/**
 * Private case-document download.
 * Demo mode streams from the private .data/uploads directory after a
 * server-side authorisation check. In Supabase mode this becomes a
 * short-lived signed URL from the private case-files bucket.
 */
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";
import { uploadsDir, getDB } from "@/lib/demo/store";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user || user.status !== "active") {
    return new Response("Unauthorized", { status: 401 });
  }

  const db = getDB();
  const doc = db.documents.find((d) => d.id === id);
  if (!doc) return new Response("Not found", { status: 404 });
  const kase = db.cases.find((c) => c.id === doc.caseId);
  if (!kase) return new Response("Not found", { status: 404 });

  // Either party-side visibility, or staff scoped to their own court.
  const isParty =
    doc.caseId &&
    (kase.filedById === user.id ||
      kase.parties.some((p) => p.userId === user.id));
  const isCourtStaff =
    (user.role === "registrar" || user.role === "judge") &&
    kase.courtId === user.courtId;
  if (!isParty && !isCourtStaff && user.role !== "admin") {
    return new Response("Forbidden", { status: 403 });
  }

  const resolved = path.resolve(uploadsDir(), doc.storagePath);
  if (!resolved.startsWith(path.resolve(uploadsDir()))) {
    return new Response("Not found", { status: 404 });
  }
  if (!fs.existsSync(resolved)) {
    return new Response("File unavailable (demo storage).", { status: 410 });
  }

  return new Response(fs.readFileSync(resolved), {
    headers: {
      "Content-Type": doc.mime || "application/octet-stream",
      "Content-Disposition": `inline; filename="${encodeURIComponent(doc.name)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
