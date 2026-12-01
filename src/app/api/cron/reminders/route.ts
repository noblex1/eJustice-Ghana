import { timingSafeEqual } from "crypto";

import { runHearingReminderSweep } from "@/lib/hearing-reminder-runner";

/**
 * Cron entry point for the automatic hearing reminders (circular
 * JS/2026/012 — timely notices).
 *
 * Trigger this route from any platform scheduler (Vercel Cron, systemd
 * timer, Windows Task Scheduler, GitHub Actions…):
 *
 *   curl -H "Authorization: Bearer $CRON_SECRET" \
 *     https://<site>/api/cron/reminders
 *
 * The in-process scheduler started by instrumentation.ts already covers a
 * long-running server; this route is for platforms where it does not stay
 * warm. Every sweep is idempotent — each (sitting, recipient, kind) is
 * delivered at most once — so overlapping triggers are harmless.
 */
export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    // Development convenience; production must configure a secret.
    return process.env.NODE_ENV !== "production";
  }

  const header = request.headers.get("authorization") ?? "";
  const bearer = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  const url = new URL(request.url);
  const provided = bearer || url.searchParams.get("secret") || "";

  const expected = Buffer.from(secret);
  const actual = Buffer.from(provided);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

async function handle(request: Request): Promise<Response> {
  if (!process.env.CRON_SECRET && process.env.NODE_ENV === "production") {
    return Response.json(
      { error: "CRON_SECRET is not configured on this deployment." },
      { status: 503 },
    );
  }
  if (!authorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await runHearingReminderSweep();
  return Response.json({ ok: true, ...summary });
}

export async function GET(request: Request): Promise<Response> {
  return handle(request);
}

export async function POST(request: Request): Promise<Response> {
  return handle(request);
}
