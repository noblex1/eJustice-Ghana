/**
 * DEMO-ONLY persistence layer.
 *
 * A single JSON file under `.data/` acts as the database while the app
 * runs without Supabase credentials. It is replaced entirely by the
 * Supabase schema + RLS policies in `supabase/migrations/` once official
 * credentials are configured. It is NOT a production data store.
 */
import "server-only";
import fs from "fs";
import path from "path";
import { buildSeed, DemoDB } from "./seed";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "demo-db.json");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

function load(): DemoDB {
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    return migrate(JSON.parse(raw) as DemoDB);
  } catch {
    const seed = buildSeed();
    save(seed);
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
  return db;
}

function save(db: DemoDB) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

/**
 * Tracks the in-flight transaction so nested `withDB` calls (e.g.
 * `writeAudit` invoked inside an admin action) share the same object and
 * do not clobber each other's writes when they save.
 */
let inFlight: DemoDB | null = null;

/** Runs a set of mutations atomically (single process demo semantics).
 *  Nested calls join the outer transaction instead of re-reading the
 *  file, so an inner save can never be over written by the outer one. */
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
 *  transaction's view (read-your-writes within an action). */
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
