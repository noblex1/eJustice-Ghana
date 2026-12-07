/**
 * DEMO-ONLY persistence layer.
 *
 * A single JSON file under `.data/` acts as the database while the app
 * runs without Supabase credentials. It is replaced entirely by the
 * Supabase schema + RLS policies in `supabase/migrations/` once official
 * credentials are configured. It is NOT a production data store.
 *
 * Serverless safety (circular requirement for the Vercel demo deploy):
 * lambdas expose a READ-ONLY app directory — only /tmp is writable. The
 * store therefore writes to /tmp when running on Vercel, and if the
 * filesystem is unwritable anywhere else it degrades to an in-memory
 * store instead of crashing the render. In that degraded mode sign-ins
 * and other writes survive only within a single server instance.
 */
import "server-only";
import fs from "fs";
import os from "os";
import path from "path";
import { buildSeed, DemoDB } from "./seed";

/* On Vercel only /tmp is writable; a long-running server keeps the
 * repo-local .data directory (git-ignored). */
const DATA_DIR =
  process.env.VERCEL || process.env.VERCEL_ENV
    ? path.join(os.tmpdir(), "ejustice-demo-data")
    : path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "demo-db.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

/** False once the filesystem refuses writes: the store then serves the
 *  seed (and later in-memory mutations) instead of throwing — a demo
 *  deployment must render, not crash. */
let persistAvailable = true;
/** In-memory state used when persistence is unavailable. */
let memoryDB: DemoDB | null = null;

function load(): DemoDB {
  if (!persistAvailable) {
    memoryDB ??= buildSeed();
    return memoryDB;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    return migrate(JSON.parse(raw) as DemoDB);
  } catch {
    const seed = buildSeed();
    save(seed); // may flip the store into memory mode on a read-only FS
    return seed;
  }
}

/**
 * Repairs an older persisted store by adding collections introduced by
 * newer feature work (judgments library, services platform etc.).
 * Without this the file load succeeds and the page then crashes on the
 * missing array.
 */
function migrate(db: DemoDB): DemoDB {
  if (typeof db.judgments === "undefined") db.judgments = buildSeed().judgments;

  /* Services platform (v2 MVP): backfill collections and seed rows into
   * pre-existing stores so the new features work without a reset. */
  const fresh = buildSeed();
  const seedBackfill: (keyof DemoDB)[] = [
    "caseTypes",
    "applications",
    "applicationEvents",
    "applicationDocuments",
    "payments",
    "conversations",
    "messages",
    "scheduledHearings",
    "assistanceRequests",
    "courtNotices",
    "courtNoticeRecipients",
    "hearingReminders",
  ];
  for (const key of seedBackfill) {
    if (typeof db[key] === "undefined") {
      (db as unknown as Record<string, unknown>)[key] = fresh[key];
    }
  }
  if (typeof db.serviceConfig === "undefined") db.serviceConfig = fresh.serviceConfig;
  if (typeof db.counters === "undefined" || typeof (db.counters as { applications?: number }).applications !== "number") {
    db.counters = { ...fresh.counters };
  }
  if (typeof db.counters.courtNotices !== "number") db.counters.courtNotices = 0;
  /* Service staff accounts must exist in older stores. */
  for (const staff of fresh.profiles.filter((p) => p.role === "staff")) {
    if (!db.profiles.some((p) => p.id === staff.id)) db.profiles.push(staff);
  }

  /* Court-level expansion: merge in the courts, officials, demonstration
   * cases and sittings added for the five-level structure. Rows are
   * matched by id, so existing (possibly edited) records are never
   * overwritten and nothing is reset. */
  const mergeById = <T extends { id: string }>(target: T[], additions: T[]) => {
    for (const row of additions) {
      if (!target.some((existing) => existing.id === row.id)) target.push(row);
    }
  };
  mergeById(db.courts, fresh.courts);
  mergeById(
    db.profiles,
    fresh.profiles.filter(
      (p) =>
        p.role === "registrar" ||
        p.role === "judge" ||
        p.role === "staff",
    ),
  );
  mergeById(db.cases, fresh.cases);
  mergeById(db.caseEvents, fresh.caseEvents);
  mergeById(db.hearings, fresh.hearings);
  mergeById(db.scheduledHearings, fresh.scheduledHearings);
  mergeById(db.notifications, fresh.notifications);
  if (db.counters.cases < fresh.counters.cases) {
    db.counters.cases = fresh.counters.cases;
  }
  if (db.counters.hearings < fresh.counters.hearings) {
    db.counters.hearings = fresh.counters.hearings;
  }
  return db;
}

function save(db: DemoDB) {
  if (!persistAvailable) {
    memoryDB = db;
    return;
  }
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch (error) {
    // Read-only filesystem (e.g. a serverless runtime): keep serving the
    // demo data from memory. Never let persistence kill a render.
    persistAvailable = false;
    memoryDB = db;
    console.warn(
      `[demo-store] persistence unavailable (${error instanceof Error ? error.message : "unknown error"}); serving in-memory demo data — sign-ins and other writes will not survive a cold start.`,
    );
  }
}

/**
 * Tracks the in-flight transaction so nested `withDB` calls (e.g.
 * `writeAudit` invoked inside an admin action) share the same object and
 * do not clobber each other's writes when they save.
 */
let inFlight: DemoDB | null = null;

/** Runs a set of mutations atomically (single process demo semantics).
 *  Nested calls join the outer transaction instead of re-reading the
 *  file, so an inner save can never over written by the outer one. */
export function withDB<T>(fn: (db: DemoDB) => T): T {
  if (inFlight) return fn(inFlight);
  const db = load();
  inFlight = db;
  try {
    const result = fn(db);
    save(db);
    return result;
  } finally {
    inFlight = null;
  }
}

/** Read-only access. While a transaction is in flight it returns that
 * transaction's view (read-your-writes within an action). */
export function getDB(): DemoDB {
  return inFlight ?? load();
}

export function uploadsDir(): string {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  return UPLOADS_DIR;
}

export function isDemoMode(): boolean {
  return !process.env.NEXT_PUBLIC_SUPABASE_URL;
}
