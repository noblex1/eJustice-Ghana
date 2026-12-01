/**
 * Server-start hook (Next.js instrumentation).
 *
 * Boots the in-process hearing-reminder scheduler so "hearing tomorrow" /
 * "hearing today" nudges go out automatically (circular JS/2026/012)
 * without any external infrastructure. Disable with
 * HEARING_REMINDER_ENABLED=false and drive /api/cron/reminders from a
 * platform cron instead.
 *
 * The scheduler module is imported dynamically inside register() so it is
 * never bundled into the Edge runtime, and only once per process (the
 * global flag survives dev-server HMR reloads).
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  // Serverless (Vercel): function instances do not stay warm, so an
  // in-process interval buys nothing there. The platform cron hitting
  // /api/cron/reminders (see vercel.json) is the supported trigger instead.
  if (process.env.VERCEL) return;
  if (process.env.HEARING_REMINDER_ENABLED === "false") return;

  const guard = globalThis as { __ejusticeHearingReminders?: boolean };
  if (guard.__ejusticeHearingReminders) return;
  guard.__ejusticeHearingReminders = true;

  const { startHearingReminderScheduler } = await import(
    "./lib/hearing-reminder-scheduler"
  );
  startHearingReminderScheduler();
}
