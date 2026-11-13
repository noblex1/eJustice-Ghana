/**
 * Document storage for the services platform (v2 MVP).
 *
 * Demo mode keeps bytes on disk under .data/uploads/ (see
 * src/app/actions/application-actions.ts and the download route).
 * Supabase mode stores them in the private `case-files` bucket
 * (0008_cutover_rls.sql) under applications/{applicationId}/{file} and
 * serves them through short-lived signed URLs from the authorized
 * download route.
 */
import "server-only";
import { CASE_FILES_BUCKET, serviceSupabase } from "./server";

/** Prefix for every services-platform document in the bucket. */
export const APPLICATIONS_PREFIX = "applications";

/** applications/{applicationId}/{uuid}-{safeName} — matches the demo
 *  store path layout so the download route stays uniform. */
export function applicationObjectPath(applicationId: string, safeName: string): string {
  return `${APPLICATIONS_PREFIX}/${applicationId}/${crypto.randomUUID()}-${safeName}`;
}

export async function uploadToCaseFilesSb(
  storagePath: string,
  bytes: Buffer,
  mime: string,
): Promise<void> {
  const { error } = await serviceSupabase().storage
    .from(CASE_FILES_BUCKET)
    .upload(storagePath, bytes, { contentType: mime, upsert: false });
  if (error) throw new Error(`Supabase storage upload failed: ${error.message}`);
}

/** Short-lived signed URL for an authorized download. */
export async function caseFileSignedUrlSb(storagePath: string): Promise<string> {
  const { data, error } = await serviceSupabase().storage
    .from(CASE_FILES_BUCKET)
    .createSignedUrl(storagePath, 60 * 5); // 5 minutes
  if (error || !data) {
    throw new Error(`Supabase storage sign failed: ${error?.message ?? "no url returned"}`);
  }
  return data.signedUrl;
}

/** Read the bytes back (used when streaming directly is preferable). */
export async function downloadFromCaseFilesSb(storagePath: string): Promise<Buffer> {
  const { data, error } = await serviceSupabase().storage
    .from(CASE_FILES_BUCKET)
    .download(storagePath);
  if (error || !data) {
    throw new Error(`Supabase storage download failed: ${error?.message ?? "no data"}`);
  }
  return Buffer.from(await data.arrayBuffer());
}
