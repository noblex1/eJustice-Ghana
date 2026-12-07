/**
 * Private document download (case documents and services-platform
 * application documents). Demo mode streams from the private
 * .data/uploads directory after a server-side authorisation check. In
 * Supabase mode the authorisation check runs first, then the browser is
 * redirected to a short-lived signed URL from the private case-files
 * bucket — bytes never pass through this route in Supabase mode.
 */
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";
import { uploadsDir, getDB } from "@/lib/demo/store";
import { getSessionUser } from "@/lib/auth";
import { userHasCourt } from "@/lib/permissions";
import { isSupabaseDataMode } from "@/lib/supabase/server";
import {
  getApplicationByIdSb,
  getApplicationDocumentSb,
} from "@/lib/supabase/services-db";
import { caseFileSignedUrlSb } from "@/lib/supabase/storage";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user || user.status !== "active") {
    return new Response("Unauthorized", { status: 401 });
  }

  if (isSupabaseDataMode()) {
    /* Services platform: application documents (§2). The applicant and
     * eJustice processing staff/admins may download; other roles are
     * refused — an application file is confidential to its client. */
    const appDoc = await getApplicationDocumentSb(id);
    if (!appDoc) return new Response("Not found", { status: 404 });
    const application = await getApplicationByIdSb(appDoc.applicationId);
    if (!application) return new Response("Not found", { status: 404 });
    const allowed =
      application.applicantId === user.id || user.role === "staff" || user.role === "admin";
    if (!allowed) {
      return new Response("Forbidden", { status: 403 });
    }
    const signedUrl = await caseFileSignedUrlSb(appDoc.storagePath);
    return new Response(null, {
      status: 302,
      headers: { Location: signedUrl, "Cache-Control": "private, no-store" },
    });
  }

  const db = getDB();
  const doc = db.documents.find((d) => d.id === id);

  if (doc) {
    const kase = db.cases.find((c) => c.id === doc.caseId);
    if (!kase) return new Response("Not found", { status: 404 });

    // Either party-side visibility, or staff scoped to their own court.
    const isParty =
      doc.caseId &&
      (kase.filedById === user.id ||
        kase.parties.some((p) => p.userId === user.id));
    const isCourtStaff =
      (user.role === "registrar" || user.role === "judge") &&
      userHasCourt(user, kase.courtId);
    if (!isParty && !isCourtStaff && user.role !== "admin") {
      return new Response("Forbidden", { status: 403 });
    }

    return serve(doc.storagePath, doc.mime, doc.name);
  }

  /* Services platform: application documents (§2). The applicant and
   * eJustice processing staff/admins may download; other roles are
   * refused — an application file is confidential to its client. */
  const appDoc = db.applicationDocuments.find((d) => d.id === id);
  if (!appDoc) return new Response("Not found", { status: 404 });
  const application = db.applications.find((a) => a.id === appDoc.applicationId);
  if (!application) return new Response("Not found", { status: 404 });
  const allowed =
    application.applicantId === user.id || user.role === "staff" || user.role === "admin";
  if (!allowed) {
    return new Response("Forbidden", { status: 403 });
  }

  return serve(appDoc.storagePath, appDoc.mime, appDoc.name);
}

/** Streams an authorised file from the demo uploads directory. */
function serve(storagePath: string, mime: string, name: string): Response {
  const resolved = path.resolve(uploadsDir(), storagePath);
  if (!resolved.startsWith(path.resolve(uploadsDir()))) {
    return new Response("Not found", { status: 404 });
  }
  if (!fs.existsSync(resolved)) {
    return new Response("File unavailable (demo storage).", { status: 410 });
  }

  return new Response(fs.readFileSync(resolved), {
    headers: {
      "Content-Type": mime || "application/octet-stream",
      "Content-Disposition": `inline; filename="${encodeURIComponent(name)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
