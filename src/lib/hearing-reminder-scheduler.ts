import "server-only";

import { runHearingReminderSweep } from "./hearing-reminder-runner";

/**
 * In-process reminder scheduler (circular JS/2026/012 — timely notices).
 *
 * `src/instrumentation.ts` starts this once per server instance. Every
 * `HEARING_REMINDER_POLL_MINUTES` (default 30) the sweep re-runs; every
 * (sitting, recipient, kind) is delivered at most once, so running often
 * is cheap and safe. A server that boots late catches up on its first
 * tick — a day-before nudge is due from 09:00 Ghana time until the
 * sitting starts, not only at 09:00 sharp.
 *
 * For platforms where the server does not stay warm (serverless), point a
 * platform cron at /api/cron/reminders instead and set
 * HEARING_REMINDER_ENABLED=false.
 */

const MIN_POLL_MINUTES = 5;
const FIRST_TICK_DELAY_MS = 15_000;

export function startHearingReminderScheduler(): void {
  const raw = Number.parseInt(process.env.HEARING_REMINDER_POLL_MINUTES ?? "", 10);
  const minutes = Number.isNaN(raw)
    ? 30
    : Math.max(MIN_POLL_MINUTES, raw);

  let running = false;
  const tick = async (): Promise<void> => {
    if (running) return; // never overlap sweeps
    running = true;
    try {
      await runHearingReminderSweep();
    } catch (error) {
      console.error(
        "[reminders] sweep failed:",
        error instanceof Error ? error.message : "unknown error",
      );
    } finally {
      running = false;
    }
  };

  const first = setTimeout(() => void tick(), FIRST_TICK_DELAY_MS);
  const interval = setInterval(() => void tick(), minutes * 60_000);
  first.unref?.();
  interval.unref?.();
  console.log(`[reminders] scheduler started — sweeping every ${minutes} minute(s)`);
}
